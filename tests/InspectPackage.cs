// Inspect release binaries without installing or running either product.
using System;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.IO.Compression;
using System.Drawing;
using System.Drawing.Imaging;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Diagnostics;
using System.Linq;

class InspectPackage {
    [DllImport("msi.dll", CharSet=CharSet.Unicode)] static extern int MsiOpenDatabase(string file, IntPtr flags, out uint db);
    [DllImport("msi.dll", CharSet=CharSet.Unicode)] static extern int MsiDatabaseOpenView(uint db,string sql,out uint view);
    [DllImport("msi.dll")] static extern int MsiViewExecute(uint view,uint parameters);
    [DllImport("msi.dll")] static extern int MsiViewFetch(uint view,out uint record);
    [DllImport("msi.dll")] static extern int MsiRecordReadStream(uint row,uint field,byte[] bytes,ref uint len);
    [DllImport("msi.dll")] static extern int MsiCloseHandle(uint handle);
    static void Ok(int code) { if(code!=0)throw new Exception("MSI API error "+code); }
    static void Check(bool ok,string label) { if(!ok)throw new Exception(label); }
    static string Hash(byte[] data) {
        using(var sha=SHA256.Create())return BitConverter.ToString(sha.ComputeHash(data)).Replace("-","");
    }
    static byte[] Read(Stream src){
        using(src)using(var dst=new MemoryStream()){src.CopyTo(dst);return dst.ToArray();}
    }
    static void Cabinet(string msi,string dest) {
        uint db=0,view=0,row=0;
        try {
            Ok(MsiOpenDatabase(msi,IntPtr.Zero,out db));
            Ok(MsiDatabaseOpenView(db,"SELECT ~Data~ FROM ~_Streams~ WHERE ~Name~='diary.cab'".Replace('~',(char)96),out view));
            Ok(MsiViewExecute(view,0));Ok(MsiViewFetch(view,out row));
            using(var file=File.Create(dest)){
                byte[] chunk=new byte[65536];uint n;
                do {n=(uint)chunk.Length;Ok(MsiRecordReadStream(row,1,chunk,ref n));file.Write(chunk,0,(int)n);}while(n>0);
            }
        } finally {foreach(uint h in new[]{row,view,db})if(h!=0)MsiCloseHandle(h);}
    }
    static void Table(dynamic db,string table) {
        dynamic v=db.OpenView("SELECT * FROM "+(char)96+table+(char)96);
        v.Execute();
        dynamic row;
        while((row=v.Fetch())!=null){
            Console.Write(table);
            for(int i=1;i<=row.FieldCount;i++)Console.Write(" | "+row.StringData[i]);
            Console.WriteLine();
        }
        v.Close();
    }
    static Assembly Inspect(string file){
        var bytes=File.ReadAllBytes(file);
        // The input is the project's own release. No entry point or form is invoked.
        var asm=Assembly.Load(bytes);
        Console.WriteLine("{0} {1} {2} {3}",Path.GetFileName(file),asm.GetName().Version,asm.ImageRuntimeVersion,Hash(bytes));
        Console.WriteLine("Managed: "+String.Join(", ",asm.GetReferencedAssemblies().Select(x=>x.Name+" "+x.Version)));
        var dlls=asm.GetTypes().SelectMany(t=>t.GetMethods(BindingFlags.Static|BindingFlags.Public|BindingFlags.NonPublic|BindingFlags.DeclaredOnly))
            .SelectMany(m=>m.GetCustomAttributes(typeof(DllImportAttribute),false).Cast<DllImportAttribute>()).Select(a=>a.Value).Distinct();
        Console.WriteLine("PInvoke: "+String.Join(", ",dlls));
        Console.WriteLine("Embedded: "+String.Join(", ",asm.GetManifestResourceNames()));
        // Scan candidate ldstr tokens in IL, not compressed image/cabinet bytes.
        const BindingFlags flags=BindingFlags.DeclaredOnly|BindingFlags.Static|BindingFlags.Instance|BindingFlags.Public|BindingFlags.NonPublic;
        int count=0;
        foreach(var t in asm.GetTypes())foreach(var m in t.GetMethods(flags).Cast<MethodBase>().Concat(t.GetConstructors(flags))){
            var body=m.GetMethodBody();
            if(body==null)continue;
            var il=body.GetILAsByteArray();
            for(int i=0;i+4<il.Length;i++)if(il[i]==0x72 && il[i+4]==0x70){
                string value;
                try{value=m.Module.ResolveString(BitConverter.ToInt32(il,i+1));}catch(ArgumentException){continue;}
                count++;
                if(Regex.IsMatch(value,@"(?i)[a-z]:[\\/]|\\\\|\\Users\\|python|pyside|qt6|site-packages|desktop\\|\.py\b|\.dll\b|\.exe\b|\.lnk\b|\.shell\b|\.png\b|\.msi\b"))
                    Console.WriteLine("String to review: "+value);
            }
        }
        Console.WriteLine("String loads checked: "+count);
        return asm;
    }
    static void Run(){
        string work=Path.GetFullPath(Path.Combine("build","audit-"+Guid.NewGuid().ToString("N").Substring(0,8)));
        string solo=Path.Combine(work,"solo");
        Directory.CreateDirectory(solo);
        Console.WriteLine("Work "+work);
        var setup=Inspect("release/Setup.exe");
        string msi=Path.Combine(work,"Diary.msi");
        File.WriteAllBytes(msi,Read(setup.GetManifestResourceStream("Diary.msi")));
        dynamic wi=Activator.CreateInstance(Type.GetTypeFromProgID("WindowsInstaller.Installer"));
        dynamic db=wi.OpenDatabase(msi,0);
        foreach(string table in new[]{"_Tables","Property","File","Media","Directory","Shortcut","Registry","RemoveFile","InstallExecuteSequence"})Table(db,table);
        string cab=Path.Combine(work,"diary.cab");
        Cabinet(msi,cab);
        var p=Process.Start(new ProcessStartInfo(Path.Combine(Environment.SystemDirectory,"expand.exe"),
            "\""+cab+"\" -F:DiaryExe -R \""+solo+"\""){UseShellExecute=false,CreateNoWindow=true});
        p.WaitForExit();Check(p.ExitCode==0,"CAB extraction failed");
        string app=Path.Combine(solo,"JouiCats.exe");
        File.Move(Directory.GetFiles(solo).Single(),app);
        var exe=Inspect(app);
        using(var ico=Icon.ExtractAssociatedIcon(app)){
            Check(ico!=null,"No app icon");
            Console.WriteLine("App icon "+ico.Size);
        }
        using(var zip=ZipFile.OpenRead("release/攘夷猫猫观察日记-免安装.zip")){
            var portable=Read(zip.GetEntry("攘夷猫猫观察日记.exe").Open());
            Check(Hash(portable)==Hash(File.ReadAllBytes(app)),"Portable differs");
            Console.WriteLine("MSI and portable EXE SHA256 match");
        }
        foreach(string id in new[]{"katsura-walk","katsura-sleep","katsura-held","takasugi-walk","takasugi-sleep","takasugi-held","together"}){
            string name=id+".png";
            var bytes=Read(exe.GetManifestResourceStream(name));
            Check(Hash(bytes)==Hash(File.ReadAllBytes("assets/"+name)),"Asset mismatch "+name);
            using(var stream=new MemoryStream(bytes))using(var image=new Bitmap(stream)){
                Check(image.RawFormat.Guid==ImageFormat.Png.Guid,"Not PNG");
                if(id!="together")Check(image.Size==new Size(600,552)&&image.GetPixel(0,0).A==0&&image.GetPixel(300,400).A>0,"Unexpected sprite "+id);
                Console.WriteLine("{0} {1}x{2} {3}",name,image.Width,image.Height,Hash(bytes));
            }
        }
        Console.WriteLine("End of package inspection. No install performed.");
    }
    static int Main(){try{Run();return 0;}catch(Exception e){Console.Error.WriteLine(e);return 1;}}
}
