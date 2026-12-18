// A local point (x, y) is the centre of the feet, y up from visibleFrame.minY.
// State is independent of AppKit, so both Mac architectures use the tested code.
#pragma once
#include <math.h>
#include <stdint.h>
#include <stdbool.h>

enum { KATSURA, TAKASUGI };
enum { WALK, SLEEP, HELD };
typedef struct {
    double x,y,speed,walk,wait,nap,awake,phase;
    int dir;
    bool manual,pressed,drag,fall;
} Cat;
typedef struct {
    Cat cats[2];
    double width,height,unit,gap,visit,followAt,meetingAt,heart,heartDelay;
    uint32_t rng;
    bool paused,social;
} World;

static double range(World *w,double lo,double hi){
    w->rng=w->rng*1664525u+1013904223u;
    return lo+(hi-lo)*(w->rng>>8)/16777216.;
}
static double clampTo(double x,double lo,double hi){return fmax(lo,fmin(hi,x));}
static bool busy(Cat *c){return c->pressed||c->drag||c->fall;}
static bool sleeps(Cat *c){return c->manual||c->nap>0;}
static int pose(Cat *c){return (c->drag||c->fall)?HELD:sleeps(c)?SLEEP:WALK;}
static void bound(World *w,Cat *c){
    c->x=clampTo(c->x,275*w->unit,w->width-286*w->unit);
    c->y=(c->drag||c->fall)?clampTo(c->y,0,w->height-530*w->unit):0;
}
static void separate(World *w,Cat *a,Cat *b){
    int side=a->x<b->x?-1:1;
    a->x=b->x+side*w->gap;bound(w,a);
    if(fabs(a->x-b->x)<w->gap*.96){a->x=b->x-side*w->gap;bound(w,a);}
    if(fabs(a->x-b->x)<w->gap*.96){b->x=a->x+side*w->gap;bound(w,b);}
}
static void layout(World *w,double width,double height,int size){
    Cat *k=&w->cats[0],*t=&w->cats[1];
    if(w->width==0){
        k->x=width*.36;t->x=width*.64;k->dir=1;t->dir=-1;
        k->walk=range(w,4,7);t->wait=range(w,1,4);
        w->social=true;w->followAt=12;w->meetingAt=4;
    }
    w->width=width;w->height=height;
    w->unit=fmin((double[]){.205,.285,.385}[size],fmin(width/1250,height/640));
    w->gap=472*w->unit;
    bound(w,k);bound(w,t);
    if(!busy(k)&&!busy(t)&&fabs(k->x-t->x)<w->gap*.96)separate(w,k,t);
}
static void stopVisit(World *w){
    w->visit=w->heart=0;w->followAt=range(w,10,28);
}
static void summon(World *w){
    if(w->cats[0].pressed||w->cats[1].pressed)return;
    stopVisit(w);w->meetingAt=1;
    for(int i=0;i<2;i++){
        Cat *c=&w->cats[i];
        c->walk=c->speed=c->phase=0;c->wait=6;c->fall=false;
        c->x=w->width*.5+(i-.5)*w->gap;bound(w,c);
    }
}
static void releaseCat(World *w,Cat *c,bool cancelled){
    if(!c->pressed)return;
    c->pressed=false;
    if(c->drag){c->drag=false;c->fall=true;}
    else if(!cancelled)c->manual=!sleeps(c);
    else return;
    c->speed=c->walk=c->nap=c->wait=c->awake=c->phase=0;
    stopVisit(w);
}
static void moveCat(World *w,int i,double dt){
    Cat *c=&w->cats[i],*other=&w->cats[1-i];
    bool active=i==KATSURA;
    if(c->pressed||c->drag)return;
    if(c->fall){
        c->speed+=1920*dt;c->y-=c->speed*dt;
        if(c->y<=0){
            c->fall=false;c->y=0;c->wait=.45;
            if(!busy(other)&&fabs(c->x-other->x)<w->gap*.9)separate(w,c,other);
        }
        return;
    }
    if(c->manual)return;
    if(c->nap>0){
        c->nap=fmax(0,c->nap-dt);
        if(c->nap==0)c->wait=c->awake=0;
        return;
    }
    if(w->paused)return;
    c->awake+=dt;
    bool follow=active&&w->visit>0&&!busy(other);
    if(follow){c->dir=c->x<other->x?1:-1;c->wait=0;c->walk=.4;}
    if(c->wait>0){c->wait-=dt;return;}
    if(c->walk<=0){
        if(c->awake>(active?55:32)&&range(w,0,1)<(active?.18:.38)){
            c->nap=range(w,12,active?25:40);c->phase=0;return;
        }
        c->dir=range(w,0,1)<.5?1:-1;
        c->walk=active?range(w,3,8):range(w,2,5);
    }
    double goal=c->x+c->dir*dt*(follow?87:active?56:34);
    bool blocked=!other->drag&&!other->fall&&(other->x-c->x)*c->dir>=0&&
                 (other->x-goal)*c->dir<w->gap;
    if(blocked)goal=other->x-c->dir*w->gap;
    c->x=goal;bound(w,c);c->walk-=dt;c->phase+=dt*9;
    if(blocked||goal!=c->x||c->walk<=0){
        c->dir*=-1;c->walk=c->phase=0;
        c->wait=active?range(w,1,3):range(w,3,8);
    }
}
static void advance(World *w,double dt){
    Cat *k=&w->cats[0],*t=&w->cats[1];
    w->heart=fmax(0,w->heart-dt);w->heartDelay-=dt;
    if(w->paused||!w->social||busy(k)||busy(t))w->visit=0;
    moveCat(w,TAKASUGI,dt);moveCat(w,KATSURA,dt);
    if(w->paused||!w->social||busy(k)||busy(t))return;
    w->visit=fmax(0,w->visit-dt);w->followAt-=dt;w->meetingAt-=dt;
    double d=fabs(k->x-t->x);
    if(w->followAt<=0){
        w->followAt=range(w,18,42);
        if(!sleeps(k)&&d>w->gap*1.18&&range(w,0,1)<(sleeps(t)?.80:.40))
            w->visit=range(w,12,22);
    }
    if(d<=w->gap*1.04&&!sleeps(k)){
        bool arrived=w->visit>0;w->visit=0;
        if(w->meetingAt<=0||arrived){
            w->meetingAt=range(w,24,48);
            if(range(w,0,1)<(sleeps(t)?.72:.35)){
                double duration=range(w,14,32);
                for(int i=0;i<2;i++){
                    Cat *c=&w->cats[i];
                    if(!c->manual){c->nap=duration;c->awake=c->walk=c->phase=0;}
                }
                if(w->heartDelay<=0&&range(w,0,1)<.24){w->heart=1.7;w->heartDelay=95;}
            }else if(arrived){k->walk=k->phase=0;k->wait=range(w,4,10);}
        }
    }
}
