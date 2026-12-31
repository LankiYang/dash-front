// macOS WKWebView, isolated in-memory store. Never opens a visible window.
#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>

static void fail(NSString *msg) {
    fprintf(stderr,"WebKit check failed: %s\n", [msg UTF8String]);
    exit(1);
}
static void delay(NSTimeInterval t) {
    NSDate *end=[NSDate dateWithTimeIntervalSinceNow:t];
    while (end.timeIntervalSinceNow>0)
        [[NSRunLoop currentRunLoop] runMode:NSDefaultRunLoopMode beforeDate:end];
}
static id run(WKWebView *view,NSString *code) {
    __block BOOL done=NO;
    __block id result=nil;
    __block NSError *why=nil;
    [view evaluateJavaScript:code completionHandler:^(id value, NSError *error){
        result=value; why=error; done=YES;
    }];
    for(int i=0;!done && i<800;i++)delay(.02);
    if (!done) fail(@"JavaScript timed out");
    if (why) fail(why.description);
    return result;
}
static void capture(WKWebView *view,NSString *filename) {
    delay(.32);
    NSString *img=run(view,@"(()=>{lab.render();let c=document.createElement('canvas'); c.width=innerWidth;c.height=innerHeight;let x=c.getContext('2d'); for(let id of ['view','screen'])x.drawImage(document.getElementById(id),0,0,c.width,c.height);return c.toDataURL('image/jpeg',.94).split(',')[1]})()");
    NSData *bytes=[[NSData alloc] initWithBase64EncodedString:img options:0];
    if(bytes.length<23000 || ![bytes writeToFile:filename atomically:YES]) fail(@"Missing or empty WebGL capture");
}
int main(int argc,const char **argv){
    @autoreleasepool {
        [NSApplication sharedApplication];
        [NSApp setActivationPolicy:NSApplicationActivationPolicyProhibited];
        WKWebViewConfiguration *cfg=[[WKWebViewConfiguration alloc] init];
        cfg.websiteDataStore=[WKWebsiteDataStore nonPersistentDataStore];
        WKUserScript *harness=[[WKUserScript alloc] initWithSource:@"window._errs=[];window.addEventListener('error',e=>_errs.push(e.message));window.requestAnimationFrame=()=>1;const originalMatch=window.matchMedia.bind(window);window.matchMedia=q=>q==='(pointer:coarse)'?{matches:true}:originalMatch(q)" injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES];
        [cfg.userContentController addUserScript:harness];
        WKWebView *view=[[WKWebView alloc] initWithFrame:NSMakeRect(0,0,844,390) configuration:cfg];
        NSString *cwd=[[NSFileManager defaultManager] currentDirectoryPath];
        NSURL *source=[NSURL fileURLWithPath:[cwd stringByAppendingPathComponent:@"大冲锋.html"]];
        NSURL *testURL=[NSURL URLWithString:[source.absoluteString stringByAppendingString:@"?test"]];
        [view loadFileURL:testURL allowingReadAccessToURL:source];
        for(int i=0;i<800&&view.loading;i++)delay(.04);
        if(view.loading) fail(@"Loading page timed out");
        NSString *state=run(view,@"JSON.stringify([location.search,innerWidth,innerHeight,typeof window.lab,document.querySelector('#status')?.textContent,window._errs])");
        printf("WKWebView %s\n",state.UTF8String);
        if(![run(view,@"!!window.lab && lab.ui.touch && document.querySelector('#intro').style.display==='none' && !lab.renderer.getContext().isContextLost()") boolValue])fail(state);
        [[NSFileManager defaultManager] createDirectoryAtPath:@"qa" withIntermediateDirectories:YES attributes:nil error:nil];
        capture(view,@"qa/WebKit-大厅.jpg");
        run(view,@"window.act=(...a)=>{for(const s of a)lab.choose(s,true);lab.render()};window.walk=(n)=>{for(let i=0;i<n;i++)lab.game.tick(1/90,{forward:1,right:0})};act('desk-room','rule-push','diff-0')");
        capture(view,@"qa/WebKit-房间.jpg");
        run(view,@"act('room-go');walk(105)");
        if(![run(view,@"lab.s.carts?.length===2&&lab.s.elapsed>1&&lab.world.id==='farm'&&lab.ui.mode==='playing'") boolValue]) fail(@"Unable to join farm");
        capture(view,@"qa/WebKit-农场.jpg");
        run(view,@"act('home','desk-locker','class-2','box-1','kit-share');document.getElementById('kitKey').value='D3RA-CPAG';document.getElementById('kitKey').dispatchEvent(new Event('input'));document.getElementById('applyKit').click();act('pack-use','desk-report','career-file')");
        if(![run(view,@"lab.s.lockers[2].active===1&&lab.s.lockers[2].packs[1][0]===1&&document.getElementById('careerTransfer').open") boolValue])fail(@"Kit and transfer dialog");
        run(view,@"document.querySelector('#careerTransfer').close();act('desk-room','rule-raid','room-go');walk(70)");
        if(![run(view,@"lab.s.raid&&lab.world.id==='dock'&&lab.s.elapsed>.6") boolValue])fail(@"Raid");
        capture(view,@"qa/WebKit-船坞.jpg");
        run(view,@"act('home','desk-room','rule-evac','room-go');walk(70)");
        if(![run(view,@"lab.s.evac&&lab.world.id==='mesa'&&lab.s.elapsed>.6") boolValue])fail(@"Evacuation");
        capture(view,@"qa/WebKit-驿站.jpg");
        if(![run(view,@"!window._errs.length&&!lab.renderer.getContext().isContextLost()") boolValue])fail(run(view,@"JSON.stringify(_errs)"));
        puts("PASS native macOS WebKit with emulated touch, lobby, maps, gear code, career, escort, raid and evacuation");
    }
    return 0;
}
