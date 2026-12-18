using System;
using System.Drawing;
namespace Joui {
    class BehaviorTests {
        static void Check(bool ok,string label){if(!ok)throw new Exception(label);}
        static void Run(){
            Garden w=new Garden(new Random(21));
            Cat k=w.K,t=w.T;
            int naps=0,hearts=0,visits=0,pairs=0;
            for(int s=0;s<3;s++)foreach(double dpi in new[]{1.0,1.25,1.5,2.0,2.5}){
                w.Layout(new Rectangle(51,20,1366,714),dpi,s);
                w.Summon();
                for(int i=0;i<30000;i++){
                    bool asleep=t.Sleeping,both=k.Sleeping&&t.Sleeping;
                    double love=w.Heart,x=k.X;
                    w.Tick(.05);
                    if(!asleep&&t.Sleeping)naps++;
                    if(love==0&&w.Heart>0)hearts++;
                    if(!both && k.Sleeping&&t.Sleeping)pairs++;
                    if(t.Sleeping&&Math.Abs(k.X-x)>80*dpi*.05)visits++;
                    foreach(Cat c in new[]{k,t}){
                        Check(c.X>=w.Area.Left+270*w.Unit && c.X<=w.Area.Right-280*w.Unit,"screen bounds");
                        Check(c.Y==w.Area.Bottom,"ground");
                    }
                    Check(Math.Abs(k.X-t.X)>=w.Gap*.93,"overlap");
                }
            }
            Check(pairs>0&&hearts>0&&naps>0&&visits>0,"interactions");
            Console.WriteLine("PASS 15 layouts, 450000 ticks. T naps {0}, simultaneous sleep entries {1}, hearts {2}, follow ticks beside sleeping T {3}",naps,pairs,hearts,visits);
            w=new Garden(new Random(193));w.Layout(new Rectangle(0,0,1920,1010),1.25,1);
            k=w.K;t=w.T;t.Toggle();bool joined=false;
            for(int i=0;i<12000;i++){
                w.Tick(.05);Check(t.Manual&&t.Sleeping,"manual sleep lost");
                if(k.Sleeping&&Math.Abs(k.X-t.X)<w.Gap*1.04)joined=true;
            }
            Check(joined,"K did not join T");
            t.Dragging=true;t.Y=0;t.X=-500;w.Clamp(t);t.Drop();
            for(int i=0;i<200;i++)w.Tick(.02);
            Check(t.Manual && t.Image==Pose.Sleep,"dropped sleeper");
            t.Toggle();Check(t.Image==Pose.Walk,"wake");
            w.Paused=true;w.Summon();double start=t.X;
            for(int i=0;i<500;i++)w.Tick(.1);
            Check(t.X==start,"pause");
            Console.WriteLine("PASS independent sleep, visit, drag, wake and pause");
        }
        static int Main(){try{Run();return 0;}catch(Exception e){Console.Error.WriteLine(e);return 1;}}
    }
}
