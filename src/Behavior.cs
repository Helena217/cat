using System;
using System.Drawing;

namespace Joui {
    enum Pose { Walk, Sleep, Held }

    // All positions are physical pixels, measured at the shared bottom anchor.
    sealed class Cat {
        public readonly bool Active;
        public double X, Y, V, Moving, Waiting, Nap, Awake, Phase;
        public int Direction;
        public bool Manual, Pressed, Dragging, Falling;
        public Cat(bool active) { Active=active; Direction=active?1:-1; }
        public bool Sleeping { get { return Manual || Nap>0; } }
        public bool Busy { get { return Pressed || Dragging || Falling; } }
        public Pose Image { get { return Dragging || Falling ? Pose.Held : Sleeping ? Pose.Sleep : Pose.Walk; } }
        public void Toggle() {
            if (Busy) return;
            Manual=!Sleeping;
            Nap=Moving=Waiting=Awake=Phase=0;
        }
        public void Drop() {
            Pressed=Dragging=false; Falling=true;
            V=Nap=Moving=Waiting=Awake=Phase=0;
        }
    }

    sealed class Garden {
        public readonly Cat K=new Cat(true), T=new Cat(false);
        readonly Random random;
        public Rectangle Area;
        public double Unit, Dpi, Heart;
        public bool Paused, Social=true;
        public double Gap { get { return 472*Unit; } }
        double nextVisit=12, nextMeeting=4, nextHeart, visit;
        public Garden(Random r) { random=r; }
        double Range(double a,double b) { return a+(b-a)*random.NextDouble(); }
        static double Limit(double x,double lo,double hi) { return Math.Max(lo,Math.Min(x,hi)); }
        public void Layout(Rectangle area, double dpi,int size) {
            bool first=Area.IsEmpty;
            Dpi=dpi; Area=area;
            Unit=Math.Min(new[]{.205,.285,.385}[size]*dpi,Math.Min(area.Width/1250.0,area.Height/640.0));
            if (first) {
                K.X=Area.Left+Area.Width*.36; T.X=Area.Left+Area.Width*.64;
                K.Moving=Range(4,7); T.Waiting=Range(1,4);
            }
            Clamp(K); Clamp(T);
            if(!K.Busy && !T.Busy && Math.Abs(K.X-T.X)<Gap*.96) Separate(K,T);
        }
        public void Clamp(Cat c) {
            c.X=Limit(c.X,Area.Left+275*Unit,Area.Right-286*Unit);
            c.Y=c.Dragging||c.Falling ? Limit(c.Y,Area.Top+530*Unit,Area.Bottom) : Area.Bottom;
        }
        public void Summon() {
            if(K.Pressed||T.Pressed)return;
            visit=Heart=0;
            foreach(Cat c in new[]{K,T}){
                c.Moving=c.Phase=c.V=0; c.Waiting=6;
                c.Falling=false;
                c.X=Area.Left+Area.Width*.5+(c.Active?-.5:.5)*Gap; Clamp(c);
            }
            nextMeeting=1;
        }
        public void BreakVisit() { visit=Heart=0; nextVisit=Range(10,28); }
        void Separate(Cat a,Cat b) {
            int side=a.X<b.X?-1:1;
            a.X=b.X+side*Gap; Clamp(a);
            if(Math.Abs(a.X-b.X)<Gap*.94){ a.X=b.X-side*Gap; Clamp(a); }
        }
        void NapTogether() {
            double duration=Range(14,32);
            foreach(Cat c in new[]{K,T}){
                if(!c.Manual){c.Nap=duration; c.Awake=c.Moving=c.Phase=0;}
            }
            if(nextHeart<=0 && random.NextDouble()<.24){Heart=1.7;nextHeart=95;}
        }
        // Ground motion, naps and gravity use seconds, independent of redraw rate.
        void Advance(Cat c,Cat other,double dt) {
            if(c.Pressed||c.Dragging)return;
            if(c.Falling) {
                c.V+=1920*Dpi*dt; c.Y+=c.V*dt;
                if(c.Y>=Area.Bottom){
                    c.Falling=false; c.Y=Area.Bottom;
                    if(!other.Busy && Math.Abs(c.X-other.X)<Gap*.90)Separate(c,other);
                    c.Waiting=.45;
                }
                return;
            }
            if(c.Manual)return;
            if(c.Nap>0) {
                c.Nap=Math.Max(0,c.Nap-dt);
                if(c.Nap==0){c.Awake=0;c.Waiting=0;}
                return;
            }
            if(Paused)return;
            c.Awake+=dt;
            bool follow=c.Active && visit>0 && !other.Busy;
            if(follow) {
                c.Direction=c.X<other.X?1:-1;
                c.Waiting=0;c.Moving=.4;
            }
            if(c.Waiting>0){c.Waiting-=dt;return;}
            if(c.Moving<=0){
                if(c.Awake>(c.Active?55:32) && random.NextDouble()<(c.Active?.18:.38)){
                    c.Nap=Range(12,c.Active?25:40);c.Phase=0;return;
                }
                c.Direction=random.Next(2)==0?-1:1;
                c.Moving=c.Active?Range(3,8):Range(2,5);
            }
            double step=(follow?87:c.Active?56:34)*Dpi*dt;
            double target=c.X+c.Direction*step;
            bool blocked=false;
            if(!other.Falling && !other.Dragging && (other.X-c.X)*c.Direction>=0 &&
                (other.X-target)*c.Direction<Gap){
                target=other.X-Gap*c.Direction; blocked=true;
            }
            c.X=target; Clamp(c); c.Moving-=dt; c.Phase+=dt*9;
            if(c.X!=target || blocked || c.Moving<=0) {
                c.Direction*=-1; c.Phase=c.Moving=0;
                c.Waiting=c.Active?Range(1,3):Range(3,8);
            }
        }
        public void Tick(double dt) {
            Heart=Math.Max(0,Heart-dt); nextHeart-=dt;
            if(Paused || !Social || K.Busy || T.Busy) visit=0;
            Advance(T,K,dt); Advance(K,T,dt);
            if(Paused||!Social||K.Busy||T.Busy)return;
            visit=Math.Max(0,visit-dt);nextVisit-=dt;nextMeeting-=dt;
            double d=Math.Abs(K.X-T.X);
            if(nextVisit<=0){
                nextVisit=Range(18,42);
                if(!K.Sleeping && d>Gap*1.18 && random.NextDouble()<(T.Sleeping?.8:.40))
                    visit=Range(12,22);
            }
            if(d<=Gap*1.04 && !K.Sleeping){
                bool arrived=visit>0;
                visit=0;
                if(nextMeeting<=0 || arrived){
                    nextMeeting=Range(24,48);
                    if(random.NextDouble()<(T.Sleeping?.72:.35))NapTogether();
                    else if(arrived){K.Moving=0;K.Waiting=Range(4,10);K.Phase=0;}
                }
            }
        }
    }
}
