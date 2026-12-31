#!/usr/bin/python3
"""Host a single short-lived room. Only the compiled game and a lobby page
are served. The match disappears when this process is closed."""
import http.server
import ipaddress
import json
import math
import os
from pathlib import Path
import re
import secrets
import socket
import subprocess
import threading
import time
import webbrowser
from collections import deque

RULES = {'tdm': (10,25,50), 'knife': (10,25,50), 'zone': (40,80,120)}
ARENAS = ('town','farm','dock','mesa')
POINTS = __ZONES__
SEATS = 5

def number(v, low, high, default=0):
    if type(v) in (int,float) and -1e9 < v < 1e9:
        return max(low,min(high,v))
    return default

def integer(v, low, high, default=0):
    return int(number(v,low,high,default))

def clean(v, n=8):
    return ''.join(c for c in str(v or '') if c.isalnum() or c in '_-·')[:n]

def choice(v, values, default):
    return v if isinstance(v,str) and v in values else default

def pack(a):
    caps=(1,1,1,5,4,4)
    return [integer(a[j],0,k) for j,k in enumerate(caps)] if isinstance(a,list) and len(a)==6 else [0]*6

def position(a):
    if not isinstance(a,list) or len(a)!=24:
        return None
    bounds=[(-60,60),(-8,44),(-65,65),(-7,7),(-1.4,1.4),(0,1),(0,7),(0,2),(0,640),(1,640),
            (0,5),(0,6),(0,6),(0,1),(0,1),(0,6),(0,6),(0,1),(0,1),(0,1),(0,1),(0,3),(-24,24),(-24,24)]
    return [number(v,*bounds[j]) for j,v in enumerate(a)]

def field_items(msg):
    # Render state only. Damage and healing use their own confirmed events.
    raw=msg.get('rockets')
    shells=[]
    if isinstance(raw,list):
        for a in raw[:8]:
            if not isinstance(a,list) or len(a)!=11:continue
            entry=[integer(a[0],1,100000000)]
            entry+=[number(n,-120,120) for n in a[1:4]]
            entry+=[number(n,-1,1) for n in a[4:7]]
            entry+=[integer(n,0,1) for n in a[7:10]]
            entry.append(number(a[10],0,31))
            shells.append(entry)
    post=msg.get('station')
    if isinstance(post,list) and len(post)==6:
        post=[number(n,-120,120) for n in post[:3]]+[number(post[3],0,1),number(post[4],0,8),number(post[5],4,6)]
    else:post=None
    return shells,post

class Room:
    def __init__(self):
        self.clients={}
        self.lock=threading.Lock()
        self.host=None
        self.serial=0
        self.round=0
        self.cfg={'map':'town','mode':'tdm','goal':10,'night':False}
        self.phase='room'
        self.events=deque(maxlen=300)
        self.event_id=0
        self.time=0
        self.last=0
        self.zone={}
        self.score=[0,0]
        self.reason=''
    def emit(self,event):
        self.event_id+=1
        event['seq']=self.event_id
        self.events.append(event)
    def counts(self):
        return [sum(p['team']==t for p in self.clients.values()) for t in range(2)]
    def change(self):
        for p in self.clients.values():
            p['ready']=False
    def remove(self, key):
        removed=self.clients.pop(key,None)
        if not removed:return
        if self.host==removed['id']:
            self.host=next((p['id'] for p in self.clients.values()),None)
        if not self.clients:
            self.phase='room'
            self.events.clear()
        elif self.phase=='battle' and min(self.counts())==0:
            self.finish('对方已离开')
        elif self.phase=='room':self.change()
    def join(self,msg,now):
        if self.phase!='room':return {'error':'正在比赛，结束后可以加入。'}
        if len(self.clients)>=SEATS*2:return {'error':'房间已满。'}
        self.serial+=1
        key=secrets.token_urlsafe(18)
        a,b=self.counts()
        p={'id':self.serial,'team':int(a>b),'name':clean(msg.get('name')) or '队员'+str(self.serial),
           'role':integer(msg.get('role'),0,6),'gear':pack(msg.get('gear')),'ready':False,
           'last':now,'seq':0,'slot':0,'data':None,'credits':{}}
        self.clients[key]=p
        if self.host is None:self.host=p['id']
        return {'key':key,'id':p['id']}
    def start(self,now):
        self.phase='battle';self.round+=1;self.score=[0,0]
        self.last=now
        self.reason=''
        self.time=600
        self.events.clear()
        self.zone={'owner':-1,'progress':0,'counts':[0,0],'contested':False,'pay':0}
        n=[0,0]
        for p in self.clients.values():
            t=p['team'];p['slot']=n[t];n[t]+=1
            p.update(data=None,credits={},life=0,spare=0,rockets=[],station=None,healer=0,healed_at=-10)
            p['stats']={k:0 for k in ['kills','deaths','assists','points','damage','heals','capture']}
    def finish(self,why):
        self.reason=why
        self.phase='result'
        self.change()
    def zone_tick(self,dt):
        z=self.zone;x,y,h,r=POINTS[self.cfg['map']]
        inside=[]
        for p in self.clients.values():
            a=p.get('data')
            if a and a[10]<=0 and a[8]>0 and a[1]<y+1.8 and math.hypot(a[0]-x,a[2]-h)<=r:inside.append(p)
        counts=[sum(p['team']==k for p in inside) for k in range(2)]
        z['counts']=counts;z['contested']=bool(min(counts))
        if z['contested'] or (not inside and z['progress']<1):return
        team=inside[0]['team'] if inside else z['owner']
        gain=dt*(1+min(2,max(counts[team]-1,0))*.48)/3
        if z['owner']!=team and z['progress']>0:
            z['progress']=max(0,z['progress']-gain);z['pay']=0
            if z['progress']<=0:z['owner']=-1
        elif z['progress']<1:
            z['owner']=team;z['progress']=min(1,z['progress']+gain)
        else:
            z['pay']+=dt
            if z['pay']>=1:
                z['pay']-=1;self.score[team]+=1
                for a in inside:
                    a['stats']['capture']+=1;a['stats']['points']+=10
    def advance(self,now):
        for key,p in list(self.clients.items()):
            if now-p['last']>(16 if self.phase=='battle' else 36):self.remove(key)
        if self.phase!='battle':return
        dt=max(0,now-self.last);self.last=now
        self.time=max(0,self.time-dt)
        if self.cfg['mode']=='zone':self.zone_tick(min(.35,dt))
        if self.time<=0:self.finish('时间到')
        elif max(self.score)>=self.cfg['goal']:self.finish('达到目标')
    def action(self,p,a,now):
        if not isinstance(a,dict) or self.phase!='battle':return
        seq=integer(a.get('seq'),0,100000000)
        if seq<=p['seq']:return
        p['seq']=seq
        kind=a.get('kind')
        target=next((q for q in self.clients.values() if q['id']==a.get('to')),None)
        event={'from':p['id'],'kind':kind,'to':a.get('to') if target else 0}
        if kind=='signal':
            event.update(code=integer(a.get('code'),0,3),team=p['team'])
            self.emit(event);return
        if kind in ('shot','boom'):
            pos=a.get('pos')
            if isinstance(pos,list) and len(pos)==3:
                event.update(pos=[number(j,-120,120) for j in pos],w=integer(a.get('w'),0,2),air=a.get('air') is True,special=a.get('special') is True)
                self.emit(event)
            return
        if not target:return
        allied=p['team']==target['team']
        if kind in ('hit','assist','push','stock'):
            if (kind in ('assist','stock'))!=allied or p is target:return
            event.update(amount=number(a.get('amount'),0,600),gun=clean(a.get('gun'),18),
                         head=bool(a.get('head')),life=target.get('life',0))
            self.emit(event)
        elif kind=='restored' and allied:
            n=integer(a.get('amount'),0,140);target['stats']['heals']+=n
            target['stats']['points']+=int(n*.5)
            if n and target is not p:
                p['healer']=target['id'];p['healed_at']=now
        elif kind=='loss' and (not allied or p is target):
            if integer(a.get('life'),0,999999)!=p['life']:return
            n=integer(a.get('amount'),1,620,1);fatal=bool(a.get('fatal'))
            event.update(amount=n,gun=clean(a.get('gun'),18),head=bool(a.get('head')),fatal=fatal)
            if target is not p:
                target['stats']['damage']+=n;p['credits'][target['id']]=now
            if fatal:
                p['stats']['deaths']+=1;p['life']+=1
                if target is not p:
                    target['stats']['kills']+=1;target['stats']['points']+=100
                    if self.cfg['mode']!='zone':self.score[target['team']]+=1
                    for q in self.clients.values():
                        covered=target['healer']==q['id'] and now-target['healed_at']<4
                        damaged=now-p['credits'].get(q['id'],-1000)<6
                        if q['team']==target['team'] and q is not target and (covered or damaged):
                            q['stats']['assists']+=1;q['stats']['points']+=35
                p['credits'].clear();p['healer']=0;p['rockets']=[];p['station']=None
            self.emit(event)
            if max(self.score)>=self.cfg['goal']:self.finish('达到目标')
    def request(self,msg):
        now=time.monotonic()
        self.advance(now)
        cmd=msg.get('cmd')
        if cmd=='join':return self.join(msg,now)
        key=msg.get('key')
        p=self.clients.get(key) if isinstance(key,str) else None
        if not p:return {'error':'已离开房间。可以重新加入。','gone':True}
        p['last']=now
        is_owner=p['id']==self.host
        tip=''
        if cmd=='leave':
            self.remove(key);return {'gone':True}
        if self.phase=='room':
            if cmd=='profile':
                p.update(name=clean(msg.get('name')) or p['name'],role=integer(msg.get('role'),0,6),gear=pack(msg.get('gear')),ready=False)
            elif cmd=='team':
                if self.counts()[1-p['team']]>=SEATS:tip='目标队伍已满'
                else:p['team']=1-p['team'];p['ready']=False
            elif cmd=='ready':
                p['ready']=not p['ready']
            elif cmd=='configure' and is_owner:
                mode=choice(msg.get('mode'),RULES,'tdm')
                target=msg.get('goal')
                self.cfg={'map':choice(msg.get('map'),ARENAS,'town'),'mode':mode,
                          'goal':target if type(target)==int and target in RULES[mode] else RULES[mode][0],
                          'night':msg.get('night') is True}
                self.change()
            elif cmd=='start' and is_owner:
                if min(self.counts())<1:tip='双方至少各需要一位玩家'
                elif any(not q['ready'] and q is not p for q in self.clients.values()):tip='请等待全部队员准备'
                else:self.start(now)
        elif self.phase=='result':
            if cmd=='reset' and is_owner:
                self.phase='room';self.change()
                for q in self.clients.values():q.update(data=None,rockets=[],station=None)
        elif cmd=='step' and msg.get('round')==self.round:
            state=position(msg.get('state'))
            if state:
                p['data']=state
                p['rockets'],p['station']=field_items(msg)
                p['role']=integer(msg.get('role'),0,6);p['gear']=pack(msg.get('gear'))
            events=msg.get('events')
            if isinstance(events,list):
                for a in events[:46]:self.action(p,a,now)
        rows=[{k:q.get(k) for k in ('id','team','name','role','gear','ready','slot','data','stats','life','rockets','station')} for q in self.clients.values()]
        cursor=integer(msg.get('since'),0,100000000)
        actions=[a for a in self.events if a['seq']>cursor and a['from']!=p['id'] and a.get('team',p['team'])==p['team']] if self.phase!='room' else []
        return {'members':rows,'host':self.host,'phase':self.phase,'cfg':self.cfg,'round':self.round,
                'score':self.score,'zone':self.zone,'time':round(self.time,3),'events':actions,'cursor':self.event_id,
                'ack':p['seq'],'tip':tip,'reason':self.reason}

room=Room()
preferred_port=47237
game=game.replace(b'<html lang=',b'<html data-room="lan" lang=',1)
page=page.replace("手机试玩","同网房间").replace("横屏进入作战房间选择地图","第一位加入者是房主，双方至少各一人").replace("每台设备独立进行人机对战。","仅与同网好友分享本页房间地址。")
page=page.replace('<p><a href="__URL__">','<p><a href="__LOCAL__" style="color:#132442;background:#ffca43;padding:10px 38px;border-radius:12px;font-weight:bold;text-decoration:none" target="_blank" rel="noopener">在这台电脑加入</a></p><p><a href="__URL__">')

class PartyHandler(Handler):
    protocol_version='HTTP/1.1'
    timeout=12
    def end_headers(self):
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('X-Frame-Options','DENY')
        super().end_headers()
    def do_GET(self):
        if verify and self.path==ticket+'?test':self.path=ticket
        super().do_GET()
    def do_POST(self):
        source=ipaddress.ip_address(self.client_address[0])
        origin='http://'+self.headers.get('Host','')
        if (not source.is_loopback and source not in net) or self.path!=ticket+'/sync' or self.headers.get('Origin',origin)!=origin or self.headers.get_content_type()!='application/json':
            self.send_error(404);return
        try:
            size=int(self.headers.get('Content-Length',0))
            if not 0<size<=24576:raise ValueError()
            msg=json.loads(self.rfile.read(size))
            if not isinstance(msg,dict):raise ValueError()
            with room.lock:
                result=json.dumps(room.request(msg),separators=(',',':'),ensure_ascii=False).encode('utf-8')
        except (ValueError,TypeError,OverflowError,RecursionError,socket.timeout):
            self.send_error(400);return
        self.send_response(200)
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Type','application/json; charset=utf-8')
        self.send_header('Content-Length',str(len(result)))
        self.end_headers()
        try:self.wfile.write(result)
        except (BrokenPipeError,ConnectionResetError,socket.timeout):pass

Handler=PartyHandler
