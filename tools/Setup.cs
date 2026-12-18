using System;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using System.Diagnostics;
using System.Drawing;
using System.Text.RegularExpressions;

[assembly: AssemblyTitle("攘夷猫猫观察日记 安装向导")]
[assembly: AssemblyVersion("0.9.2.0")]

sealed class InstallDialog : Form {
    readonly TextBox path=new TextBox();
    public string Destination {get; private set;}

    public InstallDialog(string title,string initial) {
        SuspendLayout();
        Text=title;
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        FormBorderStyle=FormBorderStyle.FixedDialog;
        MaximizeBox=MinimizeBox=false;
        StartPosition=FormStartPosition.CenterScreen;
        AutoScaleMode=AutoScaleMode.Dpi;
        AutoScaleDimensions=new SizeF(96,96);
        Font=new Font("Microsoft YaHei UI",9f);
        BackColor=SystemColors.Window;
        ForeColor=SystemColors.WindowText;
        ClientSize=new Size(496,236);
        Controls.Add(new PictureBox{Image=SystemIcons.Information.ToBitmap(),
            SizeMode=PictureBoxSizeMode.Zoom,Bounds=new Rectangle(21,21,32,32),TabStop=false});
        Controls.Add(new Label{Text="要为当前用户安装《"+title+"》吗？",
            Bounds=new Rectangle(67,17,420,24)});
        Controls.Add(new Label{Text="将创建桌面和开始菜单快捷方式，默认不开机自启动。",
            Bounds=new Rectangle(67,42,420,24),ForeColor=SystemColors.GrayText});
        Controls.Add(new Label{Text="安装位置",Bounds=new Rectangle(22,79,200,22)});
        path.Bounds=new Rectangle(22,103,365,26);
        path.Text=initial;
        path.TabIndex=0;
        Controls.Add(path);
        var browse=new Button{Text="浏览…",Bounds=new Rectangle(395,101,79,28),TabIndex=1};
        browse.Click+=Browse;
        Controls.Add(browse);
        Controls.Add(new Label{Text="免费电子无料，禁止商用及倒卖。",ForeColor=SystemColors.GrayText,
            Bounds=new Rectangle(22,145,450,24)});
        var footer=new Panel{Dock=DockStyle.Bottom,Height=55,BackColor=SystemColors.Control,TabIndex=2};
        var install=new Button{Text="安装",Bounds=new Rectangle(300,13,83,29),TabIndex=0};
        install.Click+=delegate{
            try {
                Destination=ValidateFolder(path.Text);
                DialogResult=DialogResult.OK;
            } catch(Exception ex) {
                MessageBox.Show(this,ex.Message,Text,MessageBoxButtons.OK,MessageBoxIcon.Warning);
                path.Focus();
            }
        };
        var cancel=new Button{Text="取消",Bounds=new Rectangle(391,13,83,29),TabIndex=1,DialogResult=DialogResult.Cancel};
        footer.Controls.AddRange(new Control[]{install,cancel});
        Controls.Add(footer);
        AcceptButton=install; CancelButton=cancel;
        Shown+=delegate{install.Focus();};
        ResumeLayout(true);
    }
    void Browse(object sender,EventArgs e) {
        using(var dlg=new FolderBrowserDialog()){
            dlg.Description="请选择安装文件夹，也可以新建文件夹。";
            dlg.RootFolder=Environment.SpecialFolder.MyComputer;
            string current=path.Text.Trim();
            if(Directory.Exists(current))dlg.SelectedPath=current;
            if(dlg.ShowDialog(this)==DialogResult.OK){
                path.Text=WithSubfolder(dlg.SelectedPath);
                path.Focus();path.SelectionStart=path.TextLength;
            }
        }
    }
    static string WithSubfolder(string folder){
        return folder==Path.GetPathRoot(folder)?Path.Combine(folder,"JouiCats"):folder;
    }
    public static string ValidateFolder(string input) {
        string folder=input.Trim().Replace('/','\\');
        if(!Regex.IsMatch(folder,@"^[a-zA-Z]:\\") || folder.IndexOfAny(Path.GetInvalidPathChars())>=0)
            throw new ArgumentException("请填写含盘符的完整文件夹路径，或点击“浏览”选择。");
        foreach(string part in folder.Substring(3).Split('\\')){
            if(part.IndexOfAny(Path.GetInvalidFileNameChars())>=0 || part.EndsWith(".") || part.EndsWith(" ") ||
               Regex.IsMatch(part,@"(?i)^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\.|$)"))
                throw new ArgumentException("文件夹名称无效，请检查路径中是否有特殊字符、末尾空格或句点。");
        }
        folder=WithSubfolder(Path.GetFullPath(folder)).TrimEnd('\\');
        string target=Path.Combine(folder,"JouiCats.exe");
        if(target.Length>=260)throw new PathTooLongException("路径太长，请选择层级更少的文件夹。");
        if(File.Exists(target)||Directory.Exists(target))throw new IOException("该目录已有 JouiCats.exe，请选择其他文件夹。");
        if(!Directory.Exists(Path.GetPathRoot(folder)))throw new IOException("无法访问这个磁盘，请选择其他位置。");
        string parent=folder;
        while(!Directory.Exists(parent)){
            if(File.Exists(parent))throw new IOException("路径与现有文件重名，请选择其他文件夹。");
            parent=Path.GetDirectoryName(parent);
            if(String.IsNullOrEmpty(parent))throw new IOException("无法访问此位置。");
        }
        // Check write access without creating the installation directory ahead of MSI.
        try{
            using(new FileStream(Path.Combine(parent,Path.GetRandomFileName()),FileMode.CreateNew,
                FileAccess.Write,FileShare.None,4096,FileOptions.DeleteOnClose)){}
        }catch(UnauthorizedAccessException){
            throw new IOException("此位置没有写入权限，请选择当前用户可写的文件夹。");
        }
        return folder;
    }
}
class Setup {
    const string Product="{84A6BE32-15AF-46B0-947D-B67818FEFFAD}";
    const string Title="攘夷猫猫观察日记";
    [DllImport("msi.dll",CharSet=CharSet.Unicode)]
    static extern int MsiInstallProduct(string package,string args);
    [DllImport("msi.dll",CharSet=CharSet.Unicode)]
    static extern int MsiQueryProductState(string code);
    [DllImport("msi.dll")] static extern int MsiSetInternalUI(int level,IntPtr hwnd);

    [STAThread] static int Main(string[] args){
        bool silent=args.Length==1 && args[0]=="/quiet";
        Application.EnableVisualStyles();
        string directory=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            @"Programs\JouiCats");
        string temp=Path.Combine(Path.GetTempPath(),"JouiCats-"+Guid.NewGuid().ToString("N"));
        string file=Path.Combine(temp,"Diary.msi");
        try {
            if(MsiQueryProductState(Product)==5)
                throw new Exception("已安装桌宠。如需更换位置，请先退出桌宠，在 Windows 设置的“应用”中卸载旧版，再运行安装包。");
            foreach(var folder in new[]{Environment.SpecialFolder.DesktopDirectory,Environment.SpecialFolder.Programs})
                if(File.Exists(Path.Combine(Environment.GetFolderPath(folder),Title+".lnk")))
                    throw new Exception("已有同名快捷方式，请先为它改名。");
            if(silent)directory=InstallDialog.ValidateFolder(directory);
            else using(var wizard=new InstallDialog(Title,directory)){
                if(wizard.ShowDialog()!=DialogResult.OK)return 1602;
                directory=wizard.Destination;
            }
            string target=Path.Combine(directory,"JouiCats.exe");
            Directory.CreateDirectory(temp);
            using(Stream data=Assembly.GetExecutingAssembly().GetManifestResourceStream("Diary.msi"))
            using(var output=new FileStream(file,FileMode.CreateNew,FileAccess.Write))data.CopyTo(output);
            MsiSetInternalUI(silent?2:3,IntPtr.Zero);
            // The public MSI directory property is one quoted value, even with spaces.
            int rc=MsiInstallProduct(file,"REBOOT=ReallySuppress APPDIR=\""+directory+"\"");
            if(rc!=0 && rc!=3010){
                if(!silent && rc!=1602)MessageBox.Show("安装未完成，Windows Installer 错误代码 "+rc+"。",Title);
                return rc;
            }
            if(!File.Exists(target))throw new IOException("无法找到安装后的程序。");
            if(!silent && MessageBox.Show("已安装完成。现在让两只猫来到桌面吗？",Title,MessageBoxButtons.YesNo)==DialogResult.Yes)
                Process.Start(new ProcessStartInfo(target){WorkingDirectory=directory});
            return 0;
        }catch(Exception ex){
            if(!silent) MessageBox.Show(ex.Message,Title,MessageBoxButtons.OK,MessageBoxIcon.Warning);
            return 1;
        }finally{
            try{File.Delete(file);Directory.Delete(temp);}catch(IOException){}catch(UnauthorizedAccessException){}
        }
    }
}
