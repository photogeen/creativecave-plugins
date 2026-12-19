-- Run from the repository root with lua release/check_bank.lua.
local file=assert(io.open("panel/PanelPage.lua.in"))
local code=file:read("*a")
file:close()
local start=assert(code:find("local function selectorTurn",1,true))
assert(not code:find("setFloatParameter",1,true))
local finish=assert(code:find("-- Wheel deltas",start,true))
PanelPage={}
local hostBank={0,1,2,19}
local function move(p,delta,fine,undo)
    assert(fine and undo)
    p.v=p.v+delta/22
end
local turn=assert(load("local hostBank,move=...\n"..code:sub(start,finish-1).."return bankTurn"))(hostBank,move)
local slot={}
local access={}
NI={DATA={ParameterAccess=access,StateHelper={getFocusSlot=function() return slot end}}}
MaschineHelper={getModulatedValueNormalized=function(p)return p.v end}
function number(p,n) return math.floor(p.v*n+.5) end
local p={v=0}
local shift=false
local page={ParameterHandler={Parameters={p}},Controller={getShiftPressed=function() return shift end}}
local function settle()
    local f=page.MOTarget
    if f then p.v=f.target/(f.count-1) page.MOTarget=nil end
end
for _,n in ipairs({1,2,3,10,100}) do
    for i=0,n do
        turn(page,"MO",.001,number(p,n-1),n)
        settle()
        assert(number(p,n-1)==math.min(i+1,n-1))
    end
    for i=n-1,0,-1 do
        turn(page,"MO",-1,number(p,n-1),n)
        settle()
        assert(number(p,n-1)==math.max(0,i-1))
    end
end
shift=true
turn(page,"JN",.01,0,4)
assert(not page.JNTarget)
turn(page,"JN",.01,0,4)
assert(page.JNTarget.target==1)
shift=false
p.v=2/22
page.Panel="minijvp1"
turn(page,"JV",.01,2,4)
PanelPage.jvBankFollow(page)
assert(number(p,22)==19)
p.v=0
for _,x in ipairs({1,1,1,-1}) do turn(page,"MO",x,0,10) end
assert(page.MOTarget.target==2)
slot={}
turn(page,"MO",1,0,10)
assert(page.MOTarget.target==1)
print("Bank limits, SHIFT, sparse cards and delayed updates OK")
-- Two jog detents across a missing range land on the second installed card.
p.v=1/22
page.JogSteps=2
turn(page,"JV",1,1,#hostBank)
PanelPage.jvBankFollow(page)
assert(number(p,22)==19 and page.JVTarget==nil)
page.JogSteps=nil
turn(page,"JV",-1,3,#hostBank)
PanelPage.jvBankFollow(page)
assert(number(p,22)==2)
print("Sparse 4D travel OK")
