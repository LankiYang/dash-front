#!/usr/bin/python3
# Double-click the generated .command file on macOS. No third-party Python packages are needed.
import http.server
import errno
import ipaddress
import os
from pathlib import Path
import re
import secrets
import subprocess
import webbrowser

verify = os.environ.get("DASH_LOCAL_TEST") == "1"
preferred_port = 47236
game = Path(__file__).with_name('大冲锋.html').read_bytes()
address = "127.0.0.1"
net = ipaddress.ip_network("127.0.0.0/8")
def local_network(interfaces):
    # On macOS Wi-Fi and Ethernet usually have en* names. Prefer them to
    # virtual adapters. A /32 tunnel cannot reach another device on this LAN.
    options=[]
    for block in re.split(r"\n(?=\S)",interfaces):
        name=block.partition(':')[0]
        if 'status: inactive' in block:continue
        for ip,mask in re.findall(r"inet (\d+\.\d+\.\d+\.\d+) netmask (0x[0-9a-f]+)",block):
            a=ipaddress.ip_address(ip)
            if not a.is_private or a.is_loopback or a.is_link_local:continue
            try:
                subnet=ipaddress.ip_network(ip+'/'+str(ipaddress.ip_address(int(mask,16))),strict=False)
            except ValueError:
                continue
            if subnet.prefixlen>=31:continue
            options.append((not name.startswith('en'),ip,subnet))
    return min(options,key=lambda item:item[0])[1:] if options else None
if not verify:
    network=local_network(subprocess.check_output(["/sbin/ifconfig"],text=True))
    if network:address,net=network
if not verify and address=="127.0.0.1":
    raise SystemExit("请先将电脑和手机连到同一个 Wi-Fi，再重新打开。")
ticket = '/play/'+secrets.token_urlsafe(12)
page = """<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>大冲锋 · 手机试玩</title>
<style>
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 50% 100%,#295677 0%,#14233e 85%);color:#fff;font:16px 'PingFang SC',sans-serif;display:grid;min-height:100svh;place-items:center;text-align:center}
main{padding:32px}h1{font-size:60px;letter-spacing:.06em;font-style:italic;color:#ffefaf;text-shadow:2px 4px #db861d,2px 9px #13223d;margin:0 0 22px}p{line-height:1.7}#qr{background:white;display:inline-block;border-radius:8px;padding:8px}svg{display:block;width:264px;height:264px}small{color:#abd5eb}a{color:#ffc34b}
</style><main><img style="width:min(340px,74vw)" alt="大冲锋" src="__ACE_LOGO__"><p>手机和电脑连接同一个 Wi-Fi<br>用手机相机扫码，横屏进入作战房间选择地图</p>
<div id="qr"></div><p><a href="__URL__">__URL__</a></p><small>每台设备独立进行人机对战。关闭启动终端即可停止分享。</small></main>
<script>__QR__
let qr=qrcode(0,'M')
qr.addData('__URL__')
qr.make()
document.querySelector('#qr').innerHTML=qr.createSvgTag(7,28)
</script></html>"""

class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        client=ipaddress.ip_address(self.client_address[0])
        if self.path=='/' and client.is_loopback:
            content=page
        elif self.path==ticket and (client.is_loopback or client in net):
            content=game
        else:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Type','text/html; charset=utf-8')
        self.send_header('Content-Length',str(len(content)))
        self.end_headers()
        self.wfile.write(content)
    def log_message(self,*args):
        pass
# __PARTY__
def start_service():
    global page
    # Browser storage follows the origin. Keep the port stable but issue a
    # completely new invite link each session, even on the same machine.
    host='127.0.0.1' if verify else '0.0.0.0'
    want=int(os.environ.get('DASH_TEST_PORT','0')) if verify else preferred_port
    try:
        return http.server.ThreadingHTTPServer((host,want), Handler)
    except OSError as exc:
        if exc.errno!=errno.EADDRINUSE or not want:raise
    notice="常用端口正忙。本次临时地址使用独立存档。要继续原进度，请关闭上次的启动窗口后重开。"
    page=page.replace('<small>','<small style="display:block;color:#ffcb6f">'+notice+'</small><small>',1)
    return http.server.ThreadingHTTPServer((host,0), Handler)

with start_service() as server:
    port=server.server_port
    index='http://127.0.0.1:'+str(port)+'/'
    link='http://'+address+':'+str(port)+ticket
    page=page.replace('__URL__',link).replace('__LOCAL__',index+ticket[1:]).encode('utf8')
    print('扫码页',index,'\n游戏地址',link,flush=True)
    if not verify:
        webbrowser.open(index)
    print('按 Control + C 可停止分享。',flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
