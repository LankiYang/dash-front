from pathlib import Path
import math
import json
import secrets
import threading
import time
s=Path('同网联机.command').read_text()
exec(s[s.index('from collections import deque'):s.index('room=Room()')])
room=Room()
def request(cmd,key=None,**params):
    result=room.request(dict(cmd=cmd,key=key,**params))
    assert 'error' not in result,result
    return result
keys=[request('join',name='同网'+str(i))['key'] for i in range(10)]
a,b=keys[:2]
assert room.counts()==[5,5] and 'error' in room.request({'cmd':'join'})
assert request('team',a)['tip']
for k in keys[2:]:request('leave',k)
for index,mode in enumerate(('tdm','knife','zone')):
    request('configure',a,map='mesa',mode=mode,goal=10)
    assert request('start',a)['phase']=='room'
    assert request('ready',b)['members'][1]['ready']
    n=request('start',a)['round']
    assert room.phase=='battle'
    cmd=dict(round=n,state=[0,0,0,0,0,0,0,0,150,150]+[0]*14,events=[{'to':2,'kind':'hit','amount':180,'seq':index+1}])
    request('step',a,**cmd);request('step',a,**cmd)
    assert len(request('poll',b)['events'])==1
    cmd['events']=[{'to':1,'kind':'loss','amount':150,'fatal':True,'seq':index+1}]
    request('step',b,**cmd);result=request('step',b,**cmd)
    assert result['score']==([0,0] if mode=='zone' else [1,0])
    assert result['members'][0]['stats']['kills']==1
    if mode=='zone':
        room.zone_tick(.05);assert room.zone['contested']
        room.clients[b]['data'][2]=20
        for j in range(106):room.zone_tick(.05)
        assert room.score==[2,0],room.score
    room.time=.001;room.last-=2
    assert request('poll',a)['phase']=='result'
    assert request('reset',a)['phase']=='room'
request('leave',a)
assert request('poll',b)['host']==2
request('leave',b)
assert room.phase=='room'
print('PASS 10 seats / ready gate / team switch / scoring / zone / stale events / owner transfer')
