// Pixel-only extraction of the two supplied JPEG sheets. Run from project root.
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Collections.Generic;
class Artwork {
    static int Glow(Color c) { return Math.Max(c.R, Math.Max(c.G, c.B)); }
    static int Sat(double n) { return Math.Min(255, (int)Math.Round(n)); }
    static Graphics Canvas(Bitmap b) {
        Graphics g=Graphics.FromImage(b);
        g.InterpolationMode=InterpolationMode.HighQualityBicubic;
        g.PixelOffsetMode=PixelOffsetMode.HighQuality;
        return g;
    }
    static void Extract(Bitmap sheet, string id, int x, int y, int w, int h, int pivot, double scale) {
        using (Bitmap raw=sheet.Clone(new Rectangle(x,y,w,h),PixelFormat.Format32bppArgb))
        using (Bitmap cut=new Bitmap(w,h))
        using (Bitmap result=new Bitmap(600,552)) {
            // The sheets have a black matte. Reject JPEG noise, keeping detached Zs and rays.
            int[,] v=new int[w,h];
            for(int j=0;j<h;j++) for(int i=0;i<w;i++) v[i,j]=Glow(raw.GetPixel(i,j));
            bool[,] outside=new bool[w,h];
            Queue<Point> q=new Queue<Point>(); q.Enqueue(new Point(0,0));
            while(q.Count>0){
                Point p=q.Dequeue(); int a=p.X,b=p.Y;
                if(a<0||b<0||a>=w||b>=h||outside[a,b]||v[a,b]>36)continue;
                outside[a,b]=true;
                q.Enqueue(new Point(a-1,b)); q.Enqueue(new Point(a+1,b));
                q.Enqueue(new Point(a,b-1)); q.Enqueue(new Point(a,b+1));
            }
            int bottom=0;
            for(int j=3;j<h-3;j++) for(int i=3;i<w-3;i++){
                if(outside[i,j])continue;
                bool edge=false;
                for(int a=-2;a<=2;a++)for(int b=-2;b<=2;b++) edge|=outside[i+a,j+b];
                Color col=raw.GetPixel(i,j);
                if(edge){
                    // Infer foreground from nearby fully covered pixels and undo black fringing.
                    int best=0,xx=0,yy=0;
                    for(int a=-2;a<=2;a++)for(int b=-2;b<=2;b++){
                        int l=v[i+a,j+b]-3*(a*a+b*b);
                        if(l>best){best=l;xx=a;yy=b;}
                    }
                    if(best<66) continue;
                    Color fg=raw.GetPixel(i+xx,j+yy);
                    double ratio=Math.Min(1,(double)v[i,j]/Glow(fg));
                    if(ratio<0.94){
                        double weight=Math.Min(1,(1-ratio)*1.8);
                        col=Color.FromArgb(Sat(255*ratio),
                            Sat(fg.R*weight+col.R/ratio*(1-weight)),
                            Sat(fg.G*weight+col.G/ratio*(1-weight)),
                            Sat(fg.B*weight+col.B/ratio*(1-weight)));
                    }
                }
                cut.SetPixel(i,j,col); bottom=Math.Max(bottom,j);
            }
            int width=(int)Math.Round(w*scale), height=(int)Math.Round(h*scale);
            using(Graphics g=Canvas(result)){
                g.DrawImage(cut,300-(int)Math.Round((pivot-x)*scale),544-(int)Math.Round((bottom+1)*scale),width,height);
            }
            result.Save("assets/"+id+".png",ImageFormat.Png);
            Console.WriteLine(id+" baseline "+(bottom+y));
        }
    }
    static void Main(){
        using(Bitmap a=new Bitmap("art/p1.jpg"))using(Bitmap b=new Bitmap("art/p2.jpg")){
            Extract(a,"katsura-walk",300,10,550,480,548,1);
            Extract(a,"takasugi-walk",900,10,530,480,1130,1);
            Extract(a,"katsura-sleep",300,500,550,370,547,1);
            Extract(a,"takasugi-sleep",880,500,550,370,1120,1);
            Extract(b,"katsura-held",48,0,340,362,239,1.50);
            Extract(b,"takasugi-held",48,362,340,361,237,1.48);
        }
        using(Bitmap p=new Bitmap("art/p3.png")){
            using(Bitmap banner=p.Clone(new Rectangle(108,108,1320,840),PixelFormat.Format24bppRgb))
                banner.Save("assets/together.png",ImageFormat.Png);
            // Circular white backing with a close crop of both faces.
            using(BinaryWriter bw=new BinaryWriter(File.Create("assets/pair.ico"))){
                List<byte[]> images=new List<byte[]>(); int[] sizes={16,20,24,32,40,48,64,128,256};
                int offset=6+16*sizes.Length;
                bw.Write((short)0);bw.Write((short)1);bw.Write((short)sizes.Length);
                foreach(int s in sizes){
                    using(Bitmap icon=new Bitmap(s,s))using(Graphics g=Canvas(icon))
                    using(MemoryStream stream=new MemoryStream()){
                        g.SmoothingMode=SmoothingMode.AntiAlias;
                        using(GraphicsPath path=new GraphicsPath()){
                            path.AddEllipse(0,0,s,s);g.SetClip(path);
                            g.DrawImage(p,new Rectangle(0,0,s,s),new Rectangle(234,24,1024,1024),GraphicsUnit.Pixel);
                        }
                        icon.Save(stream,ImageFormat.Png);images.Add(stream.ToArray());
                        bw.Write((byte)s);bw.Write((byte)s);bw.Write((short)0);
                        bw.Write((short)1);bw.Write((short)32);bw.Write((int)stream.Length);bw.Write(offset);
                        offset+=(int)stream.Length;
                    }
                }
                foreach(byte[] data in images)bw.Write(data);
            }
        }
        using(Bitmap grid=new Bitmap(900,560))using(Graphics g=Canvas(grid)){
            int k=0; foreach(string n in new[]{"katsura","takasugi"})foreach(string pose in new[]{"walk","sleep","held"}){
                using(Bitmap img=new Bitmap("assets/"+n+"-"+pose+".png")){
                    int x=k%3*300,y=k/3*280;
                    g.FillRectangle(k<3?Brushes.White:Brushes.Lavender,x,y,300,280);
                    g.DrawImage(img,x,y,300,276);k++;
                }
            }
            grid.Save("build/poses.png",ImageFormat.Png);
        }
    }
}
