using System;
using System.Drawing;
using System.Windows.Forms;
using System.Diagnostics;
using System.Drawing.Drawing2D;
using System.IO;
using System.Reflection;

[assembly: AssemblyTitle("攘夷猫猫观察日记")]
[assembly: AssemblyProduct("攘夷猫猫观察日记")]
[assembly: AssemblyVersion("0.9.2.0")]
namespace Joui {
    sealed class About : Form {
        readonly Bitmap duo=Art.Load("together");
        readonly float scale;
        public About(Icon icon){
            Text="关于桌宠"; Icon=icon; TopMost=true;
            AutoScaleMode=AutoScaleMode.None;
            scale=(float)Math.Min(Win.Scale(),Math.Min(Win.Area().Height/530.0,Win.Area().Width/460.0));
            FormBorderStyle=FormBorderStyle.FixedDialog; MaximizeBox=MinimizeBox=false;
            StartPosition=FormStartPosition.CenterScreen;BackColor=Color.White;
            ClientSize=new Size((int)(426*scale),(int)(456*scale));DoubleBuffered=true;
        }
        protected override void Dispose(bool disposing){ if(disposing)duo.Dispose();base.Dispose(disposing); }
        protected override bool ProcessCmdKey(ref Message m,Keys k){
            if(k==Keys.Escape || k==Keys.Enter){ Close();return true; }
            return base.ProcessCmdKey(ref m,k);
        }
        void Line(Graphics g,string content,int y,float size,string ink,bool heavy){
            using(var f=new Font("Microsoft YaHei UI",size,heavy?FontStyle.Bold:FontStyle.Regular,GraphicsUnit.Pixel))
            using(var b=new SolidBrush(ColorTranslator.FromHtml(ink)))
            using(var format=new StringFormat{Alignment=StringAlignment.Center})
                g.DrawString(content,f,b,new RectangleF(0,y,426,38),format);
        }
        protected override void OnPaint(PaintEventArgs e){
            Graphics g=e.Graphics;
            g.ScaleTransform(scale,scale);
            g.InterpolationMode=InterpolationMode.HighQualityBicubic;
            g.TextRenderingHint=System.Drawing.Text.TextRenderingHint.AntiAliasGridFit;
            g.DrawImage(duo,67,12,292,186);
            Line(g,"攘夷猫猫观察日记",207,25,"#48394F",true);
            Line(g,"高杉猫  &  桂猫",249,15,"#906587",true);
            using(var pen=new Pen(Color.FromArgb(233,219,230)))g.DrawLine(pen,43,290,383,290);
            Line(g,"本作品为参考《银魂》角色形象制作的非官方同人桌宠，",310,13,"#574D5C",false);
            Line(g,"仅供个人娱乐及非商业交流使用。",334,13,"#574D5C",false);
            Line(g,"原作相关权利归原权利人所有。",358,13,"#574D5C",false);
            using(var b=new SolidBrush(Color.FromArgb(249,243,248)))g.FillRectangle(b,0,404,426,52);
            Line(g,"免费电子无料，禁止商用及倒卖。",419,14,"#87587B",true);
        }
    }
    sealed class Diary : ApplicationContext {
        public const string Name="攘夷猫猫观察日记";
        static bool InstalledCopy(){
            try {
                using(var key=Microsoft.Win32.Registry.CurrentUser.OpenSubKey(@"Software\JouiCatsDiary")){
                    string directory=key==null?null:key.GetValue("Location") as string;
                    return !String.IsNullOrEmpty(directory) && String.Equals(
                        Application.ExecutablePath,Path.Combine(directory,"JouiCats.exe"),StringComparison.OrdinalIgnoreCase);
                }
            }catch(UnauthorizedAccessException){return false;}
             catch(System.Security.SecurityException){return false;}
             catch(IOException){return false;}
        }
        static readonly string StartLink=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Startup),
            InstalledCopy()?"JouiCatsDiary.lnk":"JouiCatsPortable.lnk");
        readonly Garden world=new Garden(new Random());
        readonly ContextMenuStrip menu=new ContextMenuStrip();
        readonly PetWindow k,t;
        readonly Layer love=new Layer(true);
        readonly NotifyIcon tray=new NotifyIcon();
        readonly Timer clock=new Timer();
        readonly Stopwatch elapsed=new Stopwatch();
        readonly Icon icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        Bitmap heart;
        About about;
        double check;
        int size=1;

        public Diary(){
            MakeMenu();
            tray.Text=Name;tray.Icon=icon;tray.ContextMenuStrip=menu;
            tray.MouseClick+=delegate(object s,MouseEventArgs e){if(e.Button==MouseButtons.Left)menu.Show(Cursor.Position);};
            tray.Visible=true;
            k=new PetWindow(world,world.K,menu);
            t=new PetWindow(world,world.T,menu);
            Layout();
            clock.Tick+=delegate{Pulse();};clock.Interval=30;elapsed.Start();clock.Start();
        }
        void Layout(){
            world.Layout(Win.Area(),Win.Scale(),size);
            k.ResizeArt();t.ResizeArt();
            if(heart!=null)heart.Dispose();
            heart=Art.Heart((int)Math.Ceiling(world.Unit*75));
            k.Draw();t.Draw();
        }
        static bool Idle(Cat c){return !c.Busy && (c.Sleeping || c.Waiting>0);}
        void Pulse(){
            double dt=Math.Min(.22,elapsed.Elapsed.TotalSeconds);elapsed.Restart();
            check-=dt;
            if(check<=0){
                check=1.5;
                if(world.Area!=Win.Area() || world.Dpi!=Win.Scale()) Layout();
            }
            if(!menu.Visible) world.Tick(dt);
            k.Draw();t.Draw();
            if(world.Heart>0){
                love.Put(heart,new Point((int)((world.K.X+world.T.X-heart.Width)*.5),
                    (int)(world.Area.Bottom-(336+(1.7-world.Heart)*50)*world.Unit)));
            }else if(love.Visible)love.Hide();
            int delay=(world.K.Falling||world.T.Falling)?16:
                (world.Heart<=0 && (world.Paused || (Idle(world.K)&&Idle(world.T))))?120:30;
            if(clock.Interval!=delay)clock.Interval=delay;
        }
        bool Startup(){
            return File.Exists(StartLink);
        }
        void ToggleStartup(){
            try {
                if(Startup()) File.Delete(StartLink);
                else {
                    dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
                    dynamic shortcut=shell.CreateShortcut(StartLink);
                    shortcut.TargetPath=Application.ExecutablePath;
                    shortcut.WorkingDirectory=Application.StartupPath;
                    shortcut.Description=Name;
                    shortcut.Save();
                }
            }catch(Exception ex){MessageBox.Show("无法修改开机自启动。\n"+ex.Message,Name);}
        }
        ToolStripMenuItem Item(string title,Action call){
            var item=new ToolStripMenuItem(title);
            if(call!=null)item.Click+=delegate{call();};
            menu.Items.Add(item);return item;
        }
        void MakeMenu(){
            menu.Font=new Font("Microsoft YaHei UI",9.5f);
            var pause=Item("暂停自动移动",delegate{world.Paused=!world.Paused;});
            Item("召唤两只猫到一起",delegate{world.Summon();k.Draw();t.Draw();});
            var sizes=Item("桌宠大小",null);
            for(int i=0;i<3;i++){
                int n=i;
                sizes.DropDownItems.Add(new[]{"小","中","大"}[i],null,delegate{size=n;Layout();});
            }
            var social=Item("随机互动",delegate{world.Social=!world.Social;world.BreakVisit();});
            var run=Item("开机自启动",ToggleStartup);
            menu.Opening+=delegate{
                pause.Text=world.Paused?"恢复自动移动":"暂停自动移动";
                social.Checked=world.Social;
                try {run.Checked=Startup();}catch{run.Enabled=false;}
                for(int n=0;n<3;n++)((ToolStripMenuItem)sizes.DropDownItems[n]).Checked=n==size;
            };
            menu.Items.Add(new ToolStripSeparator());
            Item("关于桌宠",delegate{
                if(about==null || about.IsDisposed)about=new About(icon);
                about.Show();about.Activate();
            });
            Item("退出程序",delegate{ExitThread();});
        }
        protected override void Dispose(bool disposing){
            if(disposing){
                clock.Dispose(); tray.Visible=false;tray.Dispose();
                if(about!=null)about.Dispose();
                k.Dispose();t.Dispose();love.Dispose();heart.Dispose();menu.Dispose();icon.Dispose();
            }
            base.Dispose(disposing);
        }
        [STAThread] static void Main(){
            bool first;
            using(var gate=new System.Threading.Mutex(true,@"Local\JouiCatsDiary_7D9CC3",out first)){
                if(!first)return;
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                using(var diary=new Diary())Application.Run(diary);
            }
        }
    }
}
