using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Threading;
using System.IO;
using System.Drawing;
class Launch {
    delegate bool Callback(IntPtr h,IntPtr l);
    [DllImport("user32.dll")] static extern bool EnumWindows(Callback cb, IntPtr arg);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd,out int pid);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hwnd);
    [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr hwnd,int idx);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr hwnd,out Bounds bounds);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr hwnd,int msg,IntPtr wp,IntPtr lp);
    struct Bounds {public int l,t,r,b;}
    static Process process;
    static IntPtr Find(bool layer){
        IntPtr found=IntPtr.Zero;
        EnumWindows(delegate(IntPtr h,IntPtr l){
            int pid;GetWindowThreadProcessId(h,out pid);
            if(pid==process.Id && IsWindowVisible(h)){
                bool isLayer=(GetWindowLong(h,-20)&0x80000)!=0;
                Bounds b;GetWindowRect(h,out b);
                if(layer==isLayer&&b.r-b.l>60&&b.b-b.t>60){
                    found=h;return false;
                }
            }
            return true;
        },IntPtr.Zero);return found;
    }
    static void Menu(int up){
        IntPtr cat=Find(true);
        if(cat==IntPtr.Zero)throw new Exception("cat window missing");
        Bounds b;GetWindowRect(cat,out b);
        int location=((b.b-b.t)/2<<16)+(b.r-b.l)/2;
        PostMessage(cat,516,(IntPtr)2,(IntPtr)location);
        PostMessage(cat,517,IntPtr.Zero,(IntPtr)location);
        Thread.Sleep(350);
        IntPtr m=Find(false);
        if(m==IntPtr.Zero)throw new Exception("menu missing");
        foreach(int key in new int[]{35,38,38,13}){
            if(key==38&&up--<=0)continue;
            PostMessage(m,256,(IntPtr)key,IntPtr.Zero);
            PostMessage(m,257,(IntPtr)key,IntPtr.Zero);
        }
        Thread.Sleep(750);
    }
    static int Main(string[] args){
        try{
            process=Process.Start(Path.GetFullPath(args[0]));
            process.WaitForInputIdle(5000);Thread.Sleep(800);
            if(process.HasExited||Find(true)==IntPtr.Zero)throw new Exception("no live pet");
            Console.WriteLine("PASS independent process, working set "+process.WorkingSet64/1048576+" MiB");
            if(args.Length>1 && args[1]=="installed"){
                string link=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Startup),"JouiCatsDiary.lnk");
                if(File.Exists(link))throw new Exception("already enabled");
                Console.WriteLine("PASS startup off by default");
                for(int i=0;i<3;i++){
                    Menu(2);
                    bool exists=File.Exists(link);
                    if(exists!=(i%2==0))throw new Exception("startup toggle failed");
                    if(exists){
                        dynamic sh=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
                        string target=sh.CreateShortcut(link).TargetPath;
                        if(!target.Equals(Path.GetFullPath(args[0]),StringComparison.OrdinalIgnoreCase))throw new Exception("wrong target");
                    }
                    Console.WriteLine("PASS startup "+exists);
                }
            }
            Menu(0);
            if(!process.WaitForExit(3000)||process.ExitCode!=0)throw new Exception("did not exit");
            Console.WriteLine("PASS menu exit");return 0;
        }catch(Exception e){
            Console.Error.WriteLine(e);
            if(process!=null&&!process.HasExited)process.Kill();
            return 1;
        }
    }
}
