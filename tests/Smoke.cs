using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;

class Smoke {
    [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Point p);
    [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr w,int m,IntPtr wp,IntPtr lp);
    static void Mouse(Form f,int msg,int x,int y){
        SendMessage(f.Handle,msg,(IntPtr)(msg==514||msg==517?0:1),(IntPtr)((y<<16)|(x&65535)));
    }
    static object Field(object obj,string name){
        return obj.GetType().GetField(name,BindingFlags.NonPublic|BindingFlags.Public|BindingFlags.Instance).GetValue(obj);
    }
    static void Assert(bool ok,string msg){
        if(!ok)throw new Exception(msg);Console.WriteLine("PASS "+msg);
    }
    static void Click(Form f){
        Mouse(f,513,f.Width/2,f.Height*2/3); Mouse(f,514,f.Width/2+1,f.Height*2/3);
    }
    static string Pose(object c){return c.GetType().GetProperty("Image").GetValue(c,null).ToString();}
    static int result=2;
    [STAThread] static int Main(string[] args){
        var asm=Assembly.LoadFrom(Path.GetFullPath(args[0]));
        Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
        using(var app=(ApplicationContext)Activator.CreateInstance(asm.GetType("Joui.Diary")))
        using(var timer=new Timer()){
            Form k=(Form)Field(app,"k"), t=(Form)Field(app,"t");
            object w=Field(app,"world"), c=Field(w,"K");
            var menu=(ContextMenuStrip)Field(app,"menu");
            int stage=0;
            timer.Interval=440;
            timer.Tick+=delegate{
                try{
                    switch(stage++){
                    case 0:
                        Console.WriteLine("k "+k.Bounds+" t "+t.Bounds+" dpi "+Field(w,"Dpi"));
                        Assert(k.Visible && t.Visible && k.TopMost && !k.ShowInTaskbar,"visible tool windows");
                        Point center=k.PointToScreen(new Point(k.Width/2,k.Height/2));
                        Console.WriteLine("WindowFromPoint "+WindowFromPoint(center)+" expected "+k.Handle);
                        Assert(WindowFromPoint(center)==k.Handle,"opaque pixel hit");
                        Assert(WindowFromPoint(k.PointToScreen(new Point(3,3)))!=k.Handle,"transparent corner click-through");
                        Click(k);Assert(Pose(c)=="Sleep"&&(bool)Field(c,"Manual"),"single click with jitter sleeps");
                        break;
                    case 1:
                        Assert(Pose(c)=="Sleep","manual sleep maintained");
                        Click(k); Assert(Pose(c)=="Walk","wake");
                        Mouse(k,513,k.Width/2,k.Height/2);Mouse(k,512,k.Width/2,-260);
                        Assert(Pose(c)=="Held" && k.Capture,"drag captured");
                        Mouse(k,514,k.Width/2,k.Height/6);
                        Assert((bool)Field(c,"Falling")&&!k.Capture,"release starts gravity");break;
                    case 2:break;
                    case 3:
                        Assert(Pose(c)=="Walk" && (double)Field(c,"Y")==((Rectangle)Field(w,"Area")).Bottom,"landed above taskbar");
                        Mouse(t,517,t.Width/2,t.Height/2);
                        Assert(menu.Visible,"right click menu");menu.Close();
                        menu.Items[0].PerformClick();Assert((bool)Field(w,"Paused"),"pause");
                        menu.Items[1].PerformClick();
                        Assert(Math.Abs(t.Left-k.Left-(double)w.GetType().GetProperty("Gap").GetValue(w,null))<2,"summon");
                        var sizes=((ToolStripMenuItem)menu.Items[2]).DropDownItems;
                        sizes[0].PerformClick();int small=k.Width;sizes[2].PerformClick();
                        Console.WriteLine("small "+small+" large "+k.Width+" unit "+Field(w,"Unit")+" size "+Field(app,"size"));
                        Assert(k.Width>small,"size change");
                        menu.Items[3].PerformClick();Assert(!(bool)Field(w,"Social"),"disable interactions");
                        menu.Items[0].PerformClick(); Assert(!(bool)Field(w,"Paused"),"resume");
                        menu.Items[3].PerformClick();
                        // Accelerate only the simulation, leaving production probabilities intact.
                        var tick=w.GetType().GetMethod("Tick");
                        bool joined=false;
                        for(int i=0;i<60000;i++){
                            tick.Invoke(w,new object[]{.1});
                            if((double)Field(w,"Heart")>1 && Pose(c)=="Sleep" && Pose(Field(w,"T"))=="Sleep"){
                                joined=true;break;
                            }
                        }
                        Assert(joined,"joint sleep with heart");
                        break;
                    case 4:
                        Assert(((Form)Field(app,"love")).Visible,"heart rendered");
                        menu.Items[6].PerformClick();break;
                    case 5:
                        Form about=(Form)Field(app,"about");
                        Assert(about.Visible,"about");
                        using(Bitmap b=new Bitmap(about.Width,about.Height)){
                            about.DrawToBitmap(b,new Rectangle(Point.Empty,b.Size));b.Save("build/about.png");
                        }
                        about.Close();result=0;timer.Stop();menu.Items[7].PerformClick();break;
                    }
                }catch(Exception ex){Console.WriteLine(ex);result=1;timer.Stop();app.ExitThread();}
            };
            timer.Start();Application.Run(app);
        }
        Console.WriteLine("windows after exit "+Application.OpenForms.Count);
        return Application.OpenForms.Count==0?result:3;
    }
}
