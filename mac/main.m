#if defined(JOUI_CROSS)
#import "cross/Interfaces.h"
#else
#import <AppKit/AppKit.h>
#import <ServiceManagement/ServiceManagement.h>
#endif
#include <stdlib.h>
#include "Behavior.h"

static NSString *const title=@"攘夷猫猫观察日记";
static NSImage *loadArt(NSString *name,NSString *ext) {
    NSString *file=[[NSBundle mainBundle] pathForResource:name ofType:ext];
    return file?[[NSImage alloc] initWithContentsOfFile:file]:nil;
}
static void notice(NSString *text) {
    NSAlert *alert=[NSAlert new];
    [alert setMessageText:title]; [alert setInformativeText:text];
    [alert runModal];
}
static NSPanel *floatingPanel(void) {
    NSPanel *p=[[NSPanel alloc] initWithContentRect:NSMakeRect(0,0,32,32)
        styleMask:NSWindowStyleMaskBorderless|NSWindowStyleMaskNonactivatingPanel
        backing:NSBackingStoreBuffered defer:NO];
    [p setReleasedWhenClosed:NO];[p setOpaque:NO];[p setBackgroundColor:[NSColor clearColor]];
    [p setHasShadow:NO];[p setHidesOnDeactivate:NO];[p setLevel:NSFloatingWindowLevel];
    [p setCollectionBehavior:NSWindowCollectionBehaviorCanJoinAllSpaces|
        NSWindowCollectionBehaviorIgnoresCycle|NSWindowCollectionBehaviorFullScreenNone];
    [p setIgnoresMouseEvents:YES];
    return p;
}
static NSTextField *label(NSString *text,NSRect frame,double size,bool bold,NSColor *color){
    NSTextField *t=[NSTextField labelWithString:text];
    [t setFrame:frame];[t setAlignment:NSTextAlignmentCenter];
    [t setFont:bold?[NSFont boldSystemFontOfSize:size]:[NSFont systemFontOfSize:size]];
    [t setTextColor:color];return t;
}

@class CatView;
@interface Diary : NSObject <NSApplicationDelegate,NSMenuDelegate> {
    World world;
    NSRect work, frames[2];
    NSPanel *panels[2], *heart;
    CatView *views[2];
    NSImage *art[2][3],*together;
    int shown[2],size;
    NSMenu *menu;
    NSMenuItem *pauseItem,*socialItem,*loginItem,*sizes[3];
    NSStatusItem *status;
    NSWindow *about;
    NSTimer *clock;
    double last,nextLayout,interval;
}
- (void)render;
- (void)context:(NSEvent *)event view:(NSView *)view;
- (void)drag:(int)i from:(NSPoint)down at:(NSPoint)p grip:(double)grip;
- (double)press:(int)i at:(NSPoint)p;
- (void)releaseIndex:(int)i;
@end

@interface CatView : NSImageView {
@public
    __unsafe_unretained Diary *owner;
    int index;
    NSPoint down;
    double grip;
}
@end
@implementation CatView
- (BOOL)acceptsFirstMouse:(NSEvent *)event {return YES;}
- (void)rightMouseDown:(NSEvent *)event {[owner context:event view:self];}
- (void)mouseDown:(NSEvent *)event {
    if([event modifierFlags]&NSEventModifierFlagControl){[self rightMouseDown:event];return;}
    down=[NSEvent mouseLocation];grip=[owner press:index at:down];
}
- (void)mouseDragged:(NSEvent *)event {
    [owner drag:index from:down at:[NSEvent mouseLocation] grip:grip];
}
- (void)mouseUp:(NSEvent *)event {
    [self mouseDragged:event];[owner releaseIndex:index];
}
@end

@implementation Diary
- (void)refreshScreen {
    NSScreen *primary=[[NSScreen screens] firstObject];
    if(!primary)return;
    work=[primary visibleFrame];
    layout(&world,work.size.width,work.size.height,size);
}
- (void)applicationDidChangeScreenParameters:(NSNotification *)notification {
    if(panels[0]){[self refreshScreen];[self render];}
}
- (double)press:(int)i at:(NSPoint)p {
    Cat *c=&world.cats[i];
    if(!c->fall)c->pressed=true;
    return clampTo((work.origin.x+c->x-p.x)/world.unit,-95,95);
}
- (void)drag:(int)i from:(NSPoint)down at:(NSPoint)p grip:(double)grip {
    Cat *c=&world.cats[i];
    if(!c->pressed)return;
    if(!c->drag){
        if(fabs(p.x-down.x)<5&&fabs(p.y-down.y)<5)return;
        c->drag=true;stopVisit(&world);
    }
    c->x=p.x-work.origin.x+grip*world.unit;
    c->y=p.y-work.origin.y-463*world.unit;bound(&world,c);
    [self render];
}
- (void)releaseIndex:(int)i {
    releaseCat(&world,&world.cats[i],false);[self render];
}
- (void)render {
    double u=world.unit;
    NSPoint cursor=[NSEvent mouseLocation];
    for(int i=0;i<2;i++){
        Cat *c=&world.cats[i];int state=pose(c);
        NSPanel *panel=panels[i];
        double bob=state==WALK?fabs(sin(c->phase))*7*u:0;
        NSRect f=NSMakeRect(round(work.origin.x+c->x-300*u),
            round(work.origin.y+c->y-8*u+bob),round(600*u),round(552*u));
        if(shown[i]!=state){
            [views[i] setImage:art[i][state]];shown[i]=state;
        }
        if(f.size.width!=frames[i].size.width||f.size.height!=frames[i].size.height){
            [panel setFrame:f display:YES];
        }else if(f.origin.x!=frames[i].origin.x||f.origin.y!=frames[i].origin.y){
            [panel setFrameOrigin:f.origin];
        }
        frames[i]=f;
        // Panel ignores all mouse events on clear pixels. Retain the grip during dragging.
        double x=cursor.x-f.origin.x,y=cursor.y-f.origin.y;
        bool hit=c->pressed||(x>=0&&y>=0&&x<f.size.width&&y<f.size.height&&
            [art[i][state] hitTestRect:NSMakeRect(x,y,1,1)
                withImageDestinationRect:NSMakeRect(0,0,f.size.width,f.size.height)
                context:nil hints:nil flipped:NO]);
        if([panel ignoresMouseEvents]==hit)[panel setIgnoresMouseEvents:!hit];
    }
    if(world.heart>0){
        [heart setFrameOrigin:NSMakePoint(round(work.origin.x+(world.cats[0].x+world.cats[1].x)*.5-20),
            round(work.origin.y+(336+(1.7-world.heart)*50)*u))];
        if(![heart isVisible])[heart orderFrontRegardless];
    } else if([heart isVisible])[heart orderOut:nil];
}
- (void)setInterval:(double)seconds {
    if(interval==seconds)return;
    [clock invalidate];interval=seconds;
    clock=[NSTimer scheduledTimerWithTimeInterval:seconds target:self selector:@selector(tick:) userInfo:nil repeats:YES];
}
- (void)tick:(NSTimer *)sender {
    double now=[[NSProcessInfo processInfo] systemUptime],dt=clampTo(now-last,0,.15);
    last=now;
    if(now>=nextLayout){[self refreshScreen];nextLayout=now+1;}
    for(int i=0;i<2;i++){
        Cat *c=&world.cats[i];
        if(c->pressed&&!([NSEvent pressedMouseButtons]&1))releaseCat(&world,c,true);
    }
    advance(&world,dt);[self render];
    Cat *a=&world.cats[0],*b=&world.cats[1];
    bool idle=world.paused||((sleeps(a)||a->wait>0)&&(sleeps(b)||b->wait>0));
    [self setInterval:(a->fall||b->fall)?1./60:(idle&&!world.heart?.05:1./32)];
}
- (NSMenuItem *)item:(NSString *)text inMenu:(NSMenu *)target action:(SEL)action {
    NSMenuItem *item=[[NSMenuItem alloc] initWithTitle:text action:action keyEquivalent:@""];
    if(action)[item setTarget:self];
    [target addItem:item];return item;
}
- (void)makeMenu {
    menu=[[NSMenu alloc] initWithTitle:title];[menu setDelegate:self];
    pauseItem=[self item:@"暂停自动移动" inMenu:menu action:@selector(pause:)];
    [self item:@"召唤两只猫到一起" inMenu:menu action:@selector(callBoth:)];
    NSMenu *sub=[[NSMenu alloc] initWithTitle:@"桌宠大小"];
    [[self item:@"桌宠大小" inMenu:menu action:NULL] setSubmenu:sub];
    NSString *names[]={@"小",@"中",@"大"};
    for(int i=0;i<3;i++){
        sizes[i]=[self item:names[i] inMenu:sub action:@selector(resize:)];[sizes[i] setTag:i];
    }
    socialItem=[self item:@"随机互动" inMenu:menu action:@selector(social:)];
    loginItem=[self item:@"登录时自动启动" inMenu:menu action:@selector(login:)];
    [menu addItem:[NSMenuItem separatorItem]];
    [self item:@"关于桌宠" inMenu:menu action:@selector(info:)];
    [self item:@"退出程序" inMenu:menu action:@selector(quit:)];
    status=[[NSStatusBar systemStatusBar] statusItemWithLength:26];
    NSImage *badge=loadArt(@"Pair",@"icns");[badge setSize:(NSSize){19,19}];
    [[status button] setImage:badge];[[status button] setToolTip:title];[status setMenu:menu];
}
- (void)menuNeedsUpdate:(NSMenu *)sender {
    [pauseItem setTitle:world.paused?@"恢复自动移动":@"暂停自动移动"];
    for(int i=0;i<3;i++)[sizes[i] setState:i==size];
    [socialItem setState:world.social];
    NSInteger state=[[SMAppService mainAppService] status];
    [loginItem setState:state==SMAppServiceStatusEnabled];
    [loginItem setTitle:state==SMAppServiceStatusRequiresApproval?@"登录时自动启动（待允许）":@"登录时自动启动"];
}
- (void)context:(NSEvent *)event view:(NSView *)view {
    [NSMenu popUpContextMenu:menu withEvent:event forView:view];
}
- (void)pause:(id)sender {world.paused=!world.paused;}
- (void)callBoth:(id)sender {summon(&world);[self render];}
- (void)resize:(NSMenuItem *)sender {size=(int)[sender tag];[self refreshScreen];[self render];}
- (void)social:(id)sender {world.social=!world.social;stopVisit(&world);}
- (void)login:(id)sender {
    SMAppService *service=[SMAppService mainAppService];
    NSError *error=nil;
    NSInteger state=[service status];
    BOOL ok=(state==SMAppServiceStatusEnabled||state==SMAppServiceStatusRequiresApproval)?
        [service unregisterAndReturnError:&error]:[service registerAndReturnError:&error];
    if(!ok)notice([error localizedDescription]?:@"无法更新登录项。请检查应用的位置和系统设置。");
    else if([service status]==SMAppServiceStatusRequiresApproval)
        notice(@"请在“系统设置”中搜索“登录项”，允许桌宠在登录时打开。");
}
- (void)info:(id)sender {
    if(!about){
        about=[[NSWindow alloc] initWithContentRect:NSMakeRect(0,0,426,456)
            styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable backing:NSBackingStoreBuffered defer:NO];
        [about setTitle:@"关于桌宠"];[about setReleasedWhenClosed:NO];
        [about setBackgroundColor:[NSColor whiteColor]];
        NSView *v=[about contentView];
        NSImageView *artwork=[[NSImageView alloc] initWithFrame:NSMakeRect(67,258,292,186)];
        [artwork setImage:together];[v addSubview:artwork];
        NSColor *ink=[NSColor colorWithSRGBRed:.29 green:.23 blue:.33 alpha:1];
        NSColor *plum=[NSColor colorWithSRGBRed:.55 green:.36 blue:.50 alpha:1];
        [v addSubview:label(title,NSMakeRect(0,211,426,38),25,true,ink)];
        [v addSubview:label(@"高杉猫  &  桂猫",NSMakeRect(0,176,426,24),15,true,plum)];
        [v addSubview:label(@"本作品为参考《银魂》角色形象制作的非官方同人桌宠，",NSMakeRect(0,121,426,22),13,false,ink)];
        [v addSubview:label(@"仅供个人娱乐及非商业交流使用。",NSMakeRect(0,97,426,22),13,false,ink)];
        [v addSubview:label(@"原作相关权利归原权利人所有。",NSMakeRect(0,73,426,22),13,false,ink)];
        [v addSubview:label(@"免费电子无料，禁止商用及倒卖。",NSMakeRect(0,18,426,24),14,true,plum)];
        [about center];
    }
    [[NSApplication sharedApplication] activateIgnoringOtherApps:YES];
    [about makeKeyAndOrderFront:nil];
}
- (void)quit:(id)sender {[[NSApplication sharedApplication] terminate:nil];}
- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)app {return NO;}
- (void)applicationDidFinishLaunching:(NSNotification *)notification {
    NSString *names[2][3]={{@"katsura-walk",@"katsura-sleep",@"katsura-held"},
                            {@"takasugi-walk",@"takasugi-sleep",@"takasugi-held"}};
    together=loadArt(@"together",@"png");
    for(int i=0;i<2;i++)for(int p=0;p<3;p++){
        art[i][p]=loadArt(names[i][p],@"png");
        if(!art[i][p]||!together){notice(@"图片缺失，请重新解压完整的 Mac 应用。");[self quit:nil];return;}
    }
    world.rng=arc4random();size=1;
    [self makeMenu];[self refreshScreen];
    for(int i=0;i<2;i++){
        shown[i]=-1;
        views[i]=[[CatView alloc] initWithFrame:NSMakeRect(0,0,32,32)];
        views[i]->owner=self;views[i]->index=i;
        [views[i] setImageScaling:NSImageScaleAxesIndependently];
        panels[i]=floatingPanel();[panels[i] setContentView:views[i]];
    }
    heart=floatingPanel();
    [heart setFrame:NSMakeRect(0,0,40,36) display:NO];
    [heart setContentView:label(@"♥",NSMakeRect(0,0,40,36),27,true,
        [NSColor colorWithSRGBRed:.93 green:.41 blue:.56 alpha:1])];
    [self render];[panels[0] orderFrontRegardless];[panels[1] orderFrontRegardless];
    last=[[NSProcessInfo processInfo] systemUptime];
    [self setInterval:1./32];
}
@end
int main(void){
    @autoreleasepool {
        NSApplication *app=[NSApplication sharedApplication];
        __attribute__((objc_precise_lifetime)) Diary *delegate=[Diary new];
        [app setDelegate:delegate];[app run];
    }
    return 0;
}
