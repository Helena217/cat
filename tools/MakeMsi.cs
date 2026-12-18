// Produce a per-user, compressed installer using Windows Installer's built-in
// database API. The package has only standard actions and contains no scripts.
using System;
using System.IO;
using System.Text;
using System.Collections.Generic;
class MakeMsi {
    static dynamic db;
    static string dir=Path.GetFullPath("build");
    const string name="攘夷猫猫观察日记";
    const string code="{84A6BE32-15AF-46B0-947D-B67818FEFFAD}";
    static void Import(string id,string content){
        Console.WriteLine(id);
        string path=Path.Combine(dir,id+".idt");
        File.WriteAllText(path,content.Replace('|','\t').Replace('~','|').Replace("\r","").Replace("\n","\r\n")+"\r\n",Encoding.GetEncoding(936));
        db.Import(dir,id+".idt");
    }
    static void Stream(dynamic installer,string table,string id,string file){
        dynamic record=installer.CreateRecord(2);
        record.StringData[1]=id;
        record.SetStream(2,Path.GetFullPath(file));
        dynamic view=db.OpenView("INSERT INTO `"+table+"` (`Name`, `Data`) VALUES (?, ?)");
        view.Execute(record);view.Close();
    }
    static void Main(){
        try{Build();}catch(Exception ex){Console.Error.WriteLine(ex.GetType()+" "+ex.Message+" "+ex.StackTrace);Environment.ExitCode=1;}
    }
    static void Build(){
        dynamic wi=Activator.CreateInstance(Type.GetTypeFromProgID("WindowsInstaller.Installer"));
        db=wi.OpenDatabase(Path.Combine(dir,"Diary.msi"),3);
        Import("_ForceCodepage","\n\n936|_ForceCodepage");
        dynamic summary=db.SummaryInformation[16];
        summary.Property[1]=936;summary.Property[2]="Installation Database";
        summary.Property[3]=name;summary.Property[4]="Joui Cats";
        summary.Property[7]="Intel;2052";summary.Property[9]=Guid.NewGuid().ToString("B").ToUpperInvariant();
        summary.Property[14]=300;summary.Property[15]=10;summary.Property[18]="Joui Cats";summary.Persist();
        Import("Property",@"Property|Value
s72|l0
Property|Property
ProductCode|"+code+@"
ProductName|攘夷猫猫观察日记
ProductLanguage|2052
ProductVersion|0.9.2
Manufacturer|Joui Cats
ARPPRODUCTICON|pair.ico
ARPNOMODIFY|1
ARPNOREPAIR|1
UpgradeCode|{DB0E15B0-6456-4CC3-AAED-69CC3DF85758}");
        Import("Directory",@"Directory|Directory_Parent|DefaultDir
s72|S72|l255
Directory|Directory
TARGETDIR||SourceDir
LocalAppDataFolder|TARGETDIR|.
ProgramsDir|LocalAppDataFolder|Programs
APPDIR|ProgramsDir|JouiCats
ProgramMenuFolder|TARGETDIR|.
StartupFolder|TARGETDIR|.
DesktopFolder|TARGETDIR|.");
        Import("Component",@"Component|ComponentId|Directory_|Attributes|Condition|KeyPath
s72|S38|s72|i2|S255|S72
Component|Component
App|{EF622538-0B58-449D-91BC-E86F30D205D5}|APPDIR|4||Installed");
        Import("Registry",@"Registry|Root|Key|Name|Value|Component_
s72|i2|l255|L255|L0|s72
Registry|Registry
Installed|1|Software\JouiCatsDiary|Location|[APPDIR]|App");
        // Restore the chosen folder before MSI computes file paths during uninstall.
        // AppSearch queries these tables even when only RegLocator has a record.
        Import("Signature",@"Signature|FileName|MinVersion|MaxVersion|MinSize|MaxSize|MinDate|MaxDate|Languages
s72|s255|S20|S20|I4|I4|I4|I4|S255
Signature|Signature");
        Import("CompLocator",@"Signature_|ComponentId|Type
s72|s38|I2
CompLocator|Signature_");
        Import("IniLocator",@"Signature_|FileName|Section|Key|Field|Type
s72|s255|s96|s128|I2|I2
IniLocator|Signature_");
        Import("DrLocator",@"Signature_|Parent|Path|Depth
s72|S72|S255|I2
DrLocator|Signature_|Parent|Path");
        Import("RegLocator",@"Signature_|Root|Key|Name|Type
s72|i2|s255|S255|I2
RegLocator|Signature_
SavedFolder|1|Software\JouiCatsDiary|Location|2");
        Import("AppSearch",@"Property|Signature_
s72|s72
AppSearch|Property|Signature_
APPDIR|SavedFolder");
        Import("RemoveFile",@"FileKey|Component_|FileName|DirProperty|InstallMode
s72|s72|L255|s72|i2
RemoveFile|FileKey
Auto|App|JCSTART.LNK~JouiCatsDiary.lnk|StartupFolder|2");
        Import("Feature",@"Feature|Feature_Parent|Title|Description|Display|Level|Directory_|Attributes
s38|S38|L64|L255|I2|i2|S72|i2
Feature|Feature
Main||Joui Cats||1|1|APPDIR|0");
        Import("FeatureComponents",@"Feature_|Component_
s38|s72
FeatureComponents|Feature_|Component_
Main|App");
        Import("File",@"File|Component_|FileName|FileSize|Version|Language|Attributes|Sequence
s72|s72|l255|i4|S72|S20|I2|i4
File|File
DiaryExe|App|JouiCats.exe|"+new FileInfo("build/DiaryExe").Length+"|0.9.2.0||512|1");
        Import("Media",@"DiskId|LastSequence|DiskPrompt|Cabinet|VolumeLabel|Source
i2|i4|L64|S255|S32|S72
Media|DiskId
1|1||#diary.cab||");
        string shortName="JOUICATS~"+name;
        string header=@"Shortcut|Directory_|Name|Component_|Target|Arguments|Description|Hotkey|Icon_|IconIndex|ShowCmd|WkDir
s72|s72|l128|s72|s72|S255|L255|I2|S72|I2|I2|S72
Shortcut|Shortcut
Start|ProgramMenuFolder|SHORT|App|[#DiaryExe]||攘夷猫猫观察日记||pair.ico|0|1|APPDIR
Desk|DesktopFolder|SHORT|App|[#DiaryExe]||攘夷猫猫观察日记||pair.ico|0|1|APPDIR";
        Import("Shortcut",header.Replace("SHORT",shortName));
        Import("Icon","Name|Data\ns72|v0\nIcon|Name");
        Stream(wi,"Icon","pair.ico","assets/pair.ico");
        Stream(wi,"_Streams","diary.cab","build/diary.cab");
        Import("InstallExecuteSequence",@"Action|Condition|Sequence
s72|S255|I2
InstallExecuteSequence|Action
AppSearch|Installed|400
CostInitialize||800
FileCost||900
CostFinalize||1000
InstallValidate||1400
InstallInitialize||1500
ProcessComponents||1600
UnpublishFeatures||1800
RemoveRegistryValues||2600
RemoveShortcuts||3200
RemoveFiles||3500
RemoveFolders||3600
CreateFolders||3700
InstallFiles||4000
CreateShortcuts||4500
WriteRegistryValues||5000
RegisterUser||6000
RegisterProduct||6100
PublishFeatures||6300
PublishProduct||6400
InstallFinalize||6600");
        db.Commit();
    }
}

