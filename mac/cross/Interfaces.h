// Minimal compile-time declarations for Zig/Clang on a non-Mac build host.
// A native build uses Apple's SDK headers in main.m instead.
#include <objc/objc.h>
typedef long NSInteger;
typedef unsigned long NSUInteger;
typedef struct CGPoint { double x,y; } NSPoint;
typedef struct CGSize { double width,height; } NSSize;
typedef struct CGRect { NSPoint origin; NSSize size; } NSRect;
static inline NSRect NSMakeRect(double x,double y,double w,double h){return (NSRect){{x,y},{w,h}};}
static inline NSPoint NSMakePoint(double x,double y){return (NSPoint){x,y};}
enum { NSWindowStyleMaskBorderless=0,NSWindowStyleMaskTitled=1,NSWindowStyleMaskClosable=2,
    NSWindowStyleMaskNonactivatingPanel=128,NSBackingStoreBuffered=2,NSFloatingWindowLevel=3,
    NSWindowCollectionBehaviorCanJoinAllSpaces=1,NSWindowCollectionBehaviorIgnoresCycle=64,
    NSWindowCollectionBehaviorFullScreenNone=512,NSImageScaleAxesIndependently=1,
    NSTextAlignmentCenter=1,NSEventModifierFlagControl=1<<18,
    SMAppServiceStatusEnabled=1,SMAppServiceStatusRequiresApproval=2 };
@class NSString,NSMenu,NSMenuItem,NSImage,NSColor,NSFont,NSWindow,NSView,NSEvent,NSArray,NSNotification;
@protocol NSApplicationDelegate @end
@protocol NSMenuDelegate @end
__attribute__((objc_root_class))
@interface NSObject
+ (instancetype)alloc;
+ (instancetype)new;
- (instancetype)init;
@end
@interface NSString : NSObject @end
@interface NSArray : NSObject
- (id)firstObject;
@end
@interface NSBundle : NSObject
+ (instancetype)mainBundle;
- (NSString *)pathForResource:(NSString *)name ofType:(NSString *)type;
@end
@interface NSError : NSObject
- (NSString *)localizedDescription;
@end
@interface NSProcessInfo : NSObject
+ (instancetype)processInfo;
- (double)systemUptime;
@end
@interface NSTimer : NSObject
+ (NSTimer *)scheduledTimerWithTimeInterval:(double)interval target:(id)target selector:(SEL)sel userInfo:(id)info repeats:(BOOL)repeat;
- (void)invalidate;
@end
@interface NSColor : NSObject
+ (NSColor *)clearColor;
+ (NSColor *)whiteColor;
+ (NSColor *)colorWithSRGBRed:(double)r green:(double)g blue:(double)b alpha:(double)a;
@end
@interface NSFont : NSObject
+ (NSFont *)systemFontOfSize:(double)s;
+ (NSFont *)boldSystemFontOfSize:(double)s;
@end
@interface NSView : NSObject
- (instancetype)initWithFrame:(NSRect)f;
- (void)setFrame:(NSRect)r;
- (NSRect)bounds;
- (void)addSubview:(NSView *)view;
- (NSWindow *)window;
@end
@interface NSImage : NSObject
- (instancetype)initWithContentsOfFile:(NSString *)path;
- (void)setSize:(NSSize)size;
- (BOOL)hitTestRect:(NSRect)test withImageDestinationRect:(NSRect)dst context:(id)ctx hints:(id)h flipped:(BOOL)f;
@end
@interface NSImageView : NSView
- (void)setImage:(NSImage *)img;
- (void)setImageScaling:(NSUInteger)mode;
@end
@interface NSTextField : NSView
+ (instancetype)labelWithString:(NSString *)text;
- (void)setAlignment:(NSInteger)a;
- (void)setFont:(NSFont *)f;
- (void)setTextColor:(NSColor *)color;
@end
@interface NSScreen : NSObject
+ (NSArray *)screens;
- (NSRect)visibleFrame;
@end
@interface NSWindow : NSObject
- (instancetype)initWithContentRect:(NSRect)rect styleMask:(NSUInteger)style backing:(NSUInteger)kind defer:(BOOL)defer;
- (void)setTitle:(NSString *)title;
- (void)setReleasedWhenClosed:(BOOL)value;
- (void)setOpaque:(BOOL)value;
- (void)setBackgroundColor:(NSColor *)color;
- (void)setHasShadow:(BOOL)value;
- (void)setHidesOnDeactivate:(BOOL)value;
- (void)setIgnoresMouseEvents:(BOOL)value;
- (BOOL)ignoresMouseEvents;
- (BOOL)isVisible;
- (void)setLevel:(NSInteger)level;
- (void)setCollectionBehavior:(NSUInteger)mode;
- (void)setContentView:(NSView *)view;
- (NSView *)contentView;
- (void)setFrame:(NSRect)frame display:(BOOL)display;
- (void)setFrameOrigin:(NSPoint)p;
- (void)orderFrontRegardless;
- (void)orderOut:(id)sender;
- (void)center;
- (void)makeKeyAndOrderFront:(id)sender;
@end
@interface NSPanel : NSWindow @end
@interface NSEvent : NSObject
+ (NSPoint)mouseLocation;
- (NSUInteger)modifierFlags;
+ (NSUInteger)pressedMouseButtons;
@end
@interface NSMenu : NSObject
- (instancetype)initWithTitle:(NSString *)title;
- (void)setDelegate:(id)delegate;
- (void)addItem:(NSMenuItem *)item;
+ (void)popUpContextMenu:(NSMenu *)menu withEvent:(NSEvent *)event forView:(NSView *)view;
@end
@interface NSMenuItem : NSObject
- (instancetype)initWithTitle:(NSString *)title action:(SEL)action keyEquivalent:(NSString *)key;
+ (NSMenuItem *)separatorItem;
- (void)setTarget:(id)t;
- (void)setTitle:(NSString *)title;
- (void)setState:(NSInteger)state;
- (void)setTag:(NSInteger)value;
- (NSInteger)tag;
- (void)setSubmenu:(NSMenu *)menu;
@end
@interface NSStatusBarButton : NSView
- (void)setImage:(NSImage *)image;
- (void)setToolTip:(NSString *)text;
@end
@interface NSStatusItem : NSObject
- (NSStatusBarButton *)button;
- (void)setMenu:(NSMenu *)menu;
@end
@interface NSStatusBar : NSObject
+ (NSStatusBar *)systemStatusBar;
- (NSStatusItem *)statusItemWithLength:(double)length;
@end
@interface NSApplication : NSObject
+ (instancetype)sharedApplication;
- (void)setDelegate:(id)delegate;
- (void)activateIgnoringOtherApps:(BOOL)flag;
- (void)terminate:(id)sender;
- (void)run;
@end
@interface NSAlert : NSObject
- (void)setMessageText:(NSString *)text;
- (void)setInformativeText:(NSString *)text;
- (NSInteger)runModal;
@end
@interface SMAppService : NSObject
+ (instancetype)mainAppService;
- (NSInteger)status;
- (BOOL)registerAndReturnError:(NSError **)error;
- (BOOL)unregisterAndReturnError:(NSError **)error;
@end
