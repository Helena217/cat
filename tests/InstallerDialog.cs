using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Linq;
using System.Windows.Forms;
using System.Runtime.InteropServices;
class InstallerDialogTest {
    [DllImport("user32.dll")] static extern IntPtr GetLastActivePopup(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr hwnd,int message,IntPtr wp,IntPtr lp);
    static void Check(bool good,string label) {
        if(!good)throw new Exception(label);
        Console.WriteLine("PASS "+label);
    }
    [STAThread] static int Main(string[] args){
        try{
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            var asm=Assembly.LoadFrom(Path.GetFullPath(args[0]));
            var type=asm.GetType("InstallDialog");
            string start=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),@"Programs\JouiCats");
            string custom=Path.GetFullPath(@"build\桌宠 测试\攘夷 猫猫");
            var method=type.GetMethod("ValidateFolder");
            foreach(string bad in new[]{"","relative",Path.GetPathRoot(custom)+"bad?name",custom+"\" BAD=1",custom+@"\nul"}){
                bool rejected=false;
                try{method.Invoke(null,new object[]{bad});}catch(TargetInvocationException){rejected=true;}
                Check(rejected,"invalid path rejected");
            }
            if(!File.Exists(Path.Combine(start,"JouiCats.exe")))
                Check((string)method.Invoke(null,new object[]{start})==start,"default location");
            using(var dialog=(Form)Activator.CreateInstance(type,"攘夷猫猫观察日记",start))
            using(var timer=new Timer()){
                var edit=dialog.Controls.OfType<TextBox>().Single();
                var browse=dialog.Controls.OfType<Button>().Single();
                bool opened=false;
                int count=0;
                timer.Interval=150;
                timer.Tick+=delegate {
                    IntPtr pop=GetLastActivePopup(dialog.Handle);
                    if(pop!=IntPtr.Zero && pop!=dialog.Handle){
                        opened=true;
                        PostMessage(pop,0x10,IntPtr.Zero,IntPtr.Zero);
                        timer.Stop();
                    }else if(++count>25){timer.Stop();dialog.Close();}
                };
                dialog.Shown+=delegate {
                    dialog.BeginInvoke((Action)delegate{
                        Console.WriteLine("dialog "+dialog.Size+" edit "+edit.Bounds+" browse "+browse.Bounds);
                        edit.Text=Path.Combine(Path.GetPathRoot(custom),@"桌面宠物\攘夷 猫猫");
                        using(var b=new Bitmap(dialog.Width,dialog.Height)){
                            dialog.DrawToBitmap(b,new Rectangle(Point.Empty,b.Size));
                            b.Save("build/setup-dialog.png",System.Drawing.Imaging.ImageFormat.Png);
                        }
                        edit.Text=start;
                        timer.Start();
                        browse.PerformClick();
                        Console.WriteLine("cancel kept default "+(edit.Text==start));
                        edit.Text=custom;
                        dialog.AcceptButton.PerformClick();
                    });
                };
                var result=dialog.ShowDialog();
                Check(opened,"folder picker opened");
                Check(result==DialogResult.OK && (string)type.GetProperty("Destination").GetValue(dialog,null)==custom,"Chinese/spaces returned");
            }
            return 0;
        }catch(Exception e){Console.Error.WriteLine(e);return 1;}
    }
}
