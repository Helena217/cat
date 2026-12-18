#include "Behavior.h"
#include <assert.h>
#include <stdio.h>

int main(void){
    World w={0}; w.rng=17;
    Cat *k=&w.cats[0],*t=&w.cats[1];
    int hearts=0,pairs=0,follow=0,naps=0;
    double screens[][2]={{640,360},{1280,720},{1440,875},{1728,1060},{2560,1440}};
    for(int s=0;s<3;s++)for(int j=0;j<5;j++){
        layout(&w,screens[j][0],screens[j][1],s);
        summon(&w);
        for(int tick=0;tick<30000;tick++){
            bool h=w.heart>0,p=sleeps(k)&&sleeps(t),n=sleeps(t);
            double x=k->x;
            advance(&w,.05);
            if(!h&&w.heart>0)hearts++;
            if(!p&&sleeps(k)&&sleeps(t))pairs++;
            if(!n&&sleeps(t))naps++;
            if(sleeps(t)&&fabs(k->x-x)>4)follow++;
            for(int i=0;i<2;i++){
                Cat *c=&w.cats[i];
                assert(c->x>=270*w.unit&&c->x<=w.width-280*w.unit&&c->y==0);
            }
            assert(fabs(k->x-t->x)>=w.gap*.92);
        }
    }
    assert(hearts&&pairs&&follow&&naps);
    printf("450000 ticks, 15 layouts, %d hearts, %d pair sleeps, %d follow ticks, %d naps\n",hearts,pairs,follow,naps);
    w=(World){0};w.rng=433;
    layout(&w,1512,920,1);
    t->pressed=true;releaseCat(&w,t,false);
    for(int i=0;i<11000;i++){advance(&w,.05);assert(t->manual&&pose(t)==SLEEP);}
    t->pressed=t->drag=true;t->x=-99;t->y=10000;bound(&w,t);
    assert(t->y+530*w.unit<=w.height&&pose(t)==HELD);
    releaseCat(&w,t,false);
    assert(t->fall&&!t->pressed);
    for(int i=0;i<200;i++)advance(&w,.015);
    assert(t->y==0&&pose(t)==SLEEP);
    t->pressed=true;releaseCat(&w,t,false);assert(pose(t)==WALK);
    w.paused=true;summon(&w);
    double start=k->x;
    for(int i=0;i<700;i++)advance(&w,.1);
    assert(k->x==start);
    w.paused=false;w.social=false;stopVisit(&w);
    for(int i=0;i<9000;i++){advance(&w,.1);assert(!w.heart&&!w.visit);}
    puts("PASS manual sleep, held, edge, fall, wake, summon, pause, social switch");
    return 0;
}
