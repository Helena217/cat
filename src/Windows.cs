using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Drawing.Drawing2D;
using System.Reflection;
using System.ComponentModel;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace Joui {
    static class Art {
        public static Bitmap Load(string name) {
            using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream(name+".png"))
            using(var original=new Bitmap(stream)) return new Bitmap(original);
        }
        public static Bitmap Scale(string name,double unit){
            using(Bitmap original=Load(name)){
                Bitmap result=new Bitmap((int)Math.Round(original.Width*unit),
                    (int)Math.Round(original.Height*unit),PixelFormat.Format32bppPArgb);
                using(Graphics g=Graphics.FromImage(result)){
                    g.InterpolationMode=InterpolationMode.HighQualityBicubic;
                    g.PixelOffsetMode=PixelOffsetMode.HighQuality;
                    g.DrawImage(original,0,0,result.Width,result.Height);
                }
                return result;
            }
        }
        public static Bitmap Heart(int s){
            Bitmap result=new Bitmap(s,s,PixelFormat.Format32bppPArgb);
            using(Graphics g=Graphics.FromImage(result))
            using(GraphicsPath p=new GraphicsPath())
            using(Brush b=new SolidBrush(Color.FromArgb(236,105,142))){
                g.SmoothingMode=SmoothingMode.AntiAlias;
                g.ScaleTransform(s/32f,s/32f);
                p.AddBezier(16,29,11,24,2,18,2,10);
                p.AddBezier(2,10,2,2,11,0,16,7);
                p.AddBezier(16,7,21,0,30,2,30,10);
                p.AddBezier(30,10,30,18,21,25,16,29);
                g.FillPath(b,p);g.DrawPath(Pens.White,p);
            }
            return result;
        }
    }
    static class Win {
        [StructLayout(LayoutKind.Sequential,Pack=1)]
        public struct Blend { public byte Op,Flags,Alpha,Format; }
        [DllImport("user32.dll",SetLastError=true)]
        public static extern bool UpdateLayeredWindow(IntPtr hwnd,IntPtr dest,ref Point pt,ref Size size,
            IntPtr src,ref Point origin,int key,ref Blend blend,int flags);
        [DllImport("gdi32.dll")] public static extern IntPtr CreateCompatibleDC(IntPtr dc);
        [DllImport("gdi32.dll")] public static extern IntPtr SelectObject(IntPtr dc,IntPtr obj);
        [DllImport("gdi32.dll")] public static extern bool DeleteObject(IntPtr obj);
        [DllImport("gdi32.dll")] public static extern bool DeleteDC(IntPtr dc);
        [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h,IntPtr after,int x,int y,int w,int height,int flags);
        [DllImport("user32.dll")] static extern IntPtr MonitorFromPoint(Point p,int flags);
        [DllImport("shcore.dll")] static extern int GetDpiForMonitor(IntPtr mon,int type,out uint x,out uint y);
        [DllImport("user32.dll")] static extern bool SystemParametersInfo(int action,int param,out RECT rect,int flags);
        struct RECT {public int left,top,right,bottom;}
        public static Rectangle Area() {
            RECT a;
            return SystemParametersInfo(48,0,out a,0) ? Rectangle.FromLTRB(a.left,a.top,a.right,a.bottom)
                :Screen.PrimaryScreen.WorkingArea;
        }
        public static double Scale() {
            uint x,y;
            return GetDpiForMonitor(MonitorFromPoint(Point.Empty,1),0,out x,out y)==0?x/96.0:1;
        }
    }

    // Per-pixel alpha gives native mouse pass-through wherever alpha is zero.
    class Layer : Form {
        readonly bool pass;
        Bitmap last;
        Point position;
        public Layer(bool transparent) {
            pass=transparent; FormBorderStyle=FormBorderStyle.None; ShowInTaskbar=false;
            StartPosition=FormStartPosition.Manual; TopMost=true; AutoScaleMode=AutoScaleMode.None;
        }
        protected override bool ShowWithoutActivation { get {return true;} }
        protected override CreateParams CreateParams {
            get { var p=base.CreateParams;
                p.ExStyle|=0x80000 | 0x80 | 0x08000000 | (pass?0x20:0);
                return p; }
        }
        protected override void OnHandleCreated(EventArgs e) { last=null; base.OnHandleCreated(e); }
        public void Put(Bitmap img,Point pt) {
            if(img!=last || !Visible) {
                // UpdateLayeredWindow alone can leave WinForms' cached bounds stale.
                if(Size!=img.Size) Bounds=new Rectangle(pt,img.Size);
                IntPtr dc=Win.CreateCompatibleDC(IntPtr.Zero);
                IntPtr bmp=img.GetHbitmap(Color.FromArgb(0)), old=Win.SelectObject(dc,bmp);
                try{
                    Win.Blend blend=new Win.Blend{Alpha=255,Format=1};
                    Point origin=Point.Empty; Size size=img.Size;
                    if(!Win.UpdateLayeredWindow(Handle,IntPtr.Zero,ref pt,ref size,dc,ref origin,0,ref blend,2))
                        throw new Win32Exception();
                }finally{
                    Win.SelectObject(dc,old);Win.DeleteObject(bmp);Win.DeleteDC(dc);
                }
                last=img;
                if(!Visible)Show();
            } else if(position!=pt) Win.SetWindowPos(Handle,IntPtr.Zero,pt.X,pt.Y,0,0,0x15);
            position=pt;
        }
    }

    sealed class PetWindow : Layer {
        readonly Cat cat;
        readonly Garden garden;
        readonly Bitmap[] frames=new Bitmap[3];
        readonly ContextMenuStrip menu;
        Point start;
        double dx,dy;
        public PetWindow(Garden world,Cat c,ContextMenuStrip context):base(false){
            garden=world;cat=c;menu=context;Text=c.Active?"桂猫":"高杉猫";
            Cursor=Cursors.Hand;
        }
        void ClearFrames(){ foreach(Bitmap f in frames) if(f!=null)f.Dispose(); }
        protected override void Dispose(bool disposing){if(disposing)ClearFrames();base.Dispose(disposing);}
        public void ResizeArt(){
            ClearFrames();
            string prefix=cat.Active?"katsura-":"takasugi-";
            int i=0;
            foreach(string s in new[]{"walk","sleep","held"}) frames[i++]=Art.Scale(prefix+s,garden.Unit);
        }
        public void Draw(){
            Bitmap img=frames[(int)cat.Image];
            double bob=cat.Image==Pose.Walk ? Math.Abs(Math.Sin(cat.Phase))*7*garden.Unit : 0;
            Put(img,new Point((int)Math.Round(cat.X-img.Width*.5),
                (int)Math.Round(cat.Y-img.Height+8*garden.Unit-bob)));
        }
        protected override void OnMouseDown(MouseEventArgs e){
            base.OnMouseDown(e);
            if(e.Button!=MouseButtons.Left || cat.Falling)return;
            start=PointToScreen(e.Location);
            cat.Pressed=true;Capture=true;
            // Keep the grip on the crown even when lifting by a paw or tail.
            dx=Math.Max(-95,Math.Min(95,(cat.X-start.X)/garden.Unit));
            dy=463;
        }
        void Track(Point p){
            if(!cat.Pressed)return;
            if(!cat.Dragging){
                int threshold=(int)Math.Ceiling(5*garden.Dpi);
                if(Math.Abs(p.X-start.X)<threshold && Math.Abs(p.Y-start.Y)<threshold)return;
                cat.Dragging=true; garden.BreakVisit();
            }
            cat.X=p.X+dx*garden.Unit;cat.Y=p.Y+dy*garden.Unit;garden.Clamp(cat);Draw();
        }
        protected override void OnMouseMove(MouseEventArgs e){base.OnMouseMove(e);Track(PointToScreen(e.Location));}
        protected override void OnMouseUp(MouseEventArgs e){
            if(e.Button==MouseButtons.Left && cat.Pressed){
                Track(PointToScreen(e.Location));
                cat.Pressed=false;
                if(cat.Dragging)cat.Drop(); else {cat.Toggle();garden.BreakVisit();}
                Capture=false;Draw();
            } else if(e.Button==MouseButtons.Right && !cat.Pressed)menu.Show(PointToScreen(e.Location));
            base.OnMouseUp(e);
        }
        protected override void OnMouseCaptureChanged(EventArgs e){
            base.OnMouseCaptureChanged(e);
            if(!Capture && cat.Pressed){cat.Pressed=false;if(cat.Dragging)cat.Drop();}
        }
    }
}
