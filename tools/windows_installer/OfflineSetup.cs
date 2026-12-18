// Per-user, side-by-side installation. The setup only writes program files and shortcuts.
// Compile with build_offline.py. The payload is the same ZIP as the portable release.
using System;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Security.Cryptography;
using System.Windows.Forms;
using System.ComponentModel;

internal static class OfflineSetup {
    const string Product = "AML Intelligence";
    const string Version = "__VERSION__";
    const string Digest = "__SHA256__";
    static string Name = Product + " " + Version;
    static string Local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
    static string Root = Local.Length > 90 ? Path.Combine(Local,"AML-"+Version) : Path.Combine(Local,"Programs",Name);

    static string Inside(string folder, string name) {
        string prefix = Product + "/";
        if (!name.StartsWith(prefix,StringComparison.Ordinal) || name.Contains(":") || name.Contains("..") || name.Contains("\\"))
            throw new InvalidDataException("Unexpected file name.");
        string file = Path.GetFullPath(Path.Combine(folder,name.Substring(prefix.Length)));
        if (!file.StartsWith(Path.GetFullPath(folder) + "\\",StringComparison.OrdinalIgnoreCase))
            throw new InvalidDataException("Unexpected file path.");
        return file;
    }

    static void Unpack(string folder, bool verifyOnly) {
        using (Stream stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("Payload.zip")) {
            using (var sha = SHA256.Create()) {
                string hash = BitConverter.ToString(sha.ComputeHash(stream)).Replace("-","");
                if (!String.Equals(hash,Digest,StringComparison.OrdinalIgnoreCase))
                    throw new InvalidDataException("The installation package is damaged.");
            }
            stream.Position = 0;
            using (var zip = new ZipArchive(stream, ZipArchiveMode.Read)) {
                if (zip.GetEntry(Product+"/runtime/pythonw.exe")==null || zip.GetEntry(Product+"/app/backend/launcher.py")==null)
                    throw new InvalidDataException("Missing runtime or application.");
                foreach (var item in zip.Entries) {
                    var path = Inside(folder, item.FullName);
                    if (!verifyOnly) Directory.CreateDirectory(Path.GetDirectoryName(path));
                    using (var src = item.Open())
                    using (var dst = verifyOnly ? Stream.Null : File.Open(path,FileMode.CreateNew,FileAccess.Write))
                        src.CopyTo(dst);
                }
            }
        }
    }

    static void Shortcut(string folder, string title, string target, string args) {
        Directory.CreateDirectory(folder);
        string file = Path.Combine(folder,title+".lnk");
        if (File.Exists(file)) return;
        dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        dynamic link = shell.CreateShortcut(file);
        link.TargetPath = Path.Combine(Root,target);
        link.WorkingDirectory = Root;
        link.IconLocation = Path.Combine(Root,"app.ico");
        if (args!=null) link.Arguments = args;
        link.Save();
    }

    static void Install() {
        if (Directory.Exists(Root)) throw new IOException("This version already exists in "+Root+". Open the existing installation or move its program folder first.");
        var temp = Path.Combine(Path.GetDirectoryName(Root), "aml-" + Guid.NewGuid().ToString("N").Substring(0,12));
        Directory.CreateDirectory(temp);
        Unpack(temp,false);
        Directory.Move(temp,Root);
        string menu = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs),Name);
        string args = "\"" + Path.Combine(Root,@"app\backend\launcher.py") + "\"";
        Shortcut(menu, Name, @"runtime\pythonw.exe", args);
        Shortcut(menu, "Fictional training case", @"runtime\pythonw.exe", args + " --demo");
        Shortcut(menu, "Web version (local)", "Start web version.bat", null);
        Shortcut(menu, "User guide", "User Guide.html", null);
        Shortcut(menu, "Quick Search", "AML_Quick_Search.html", null);
        Shortcut(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),Name,@"runtime\pythonw.exe",args);
    }

    [STAThread]
    static int Main(string[] args) {
        // The Framework compiler defaults to legacy path handling even on modern Windows.
        AppContext.SetSwitch("Switch.System.IO.UseLegacyPathHandling",false);
        AppContext.SetSwitch("Switch.System.IO.BlockLongPaths",false);
        if (args.Length==1 && args[0]=="--verify") {
            try { Unpack(Root,true); return 0; }
            catch (Exception error) { Console.Error.WriteLine(error.ToString()); return 1; }
        }
        Application.EnableVisualStyles();
        if (MessageBox.Show("Install "+Name+" for this Windows account?\n\n"+Root+
          "\n\nSetup adds a desktop shortcut and Start menu entries. Close older versions first. Back up existing data before opening this version, which upgrades the database.\n\nUse fictional cases for the demonstration.",
          Name,MessageBoxButtons.OKCancel,MessageBoxIcon.Information)!=DialogResult.OK) return 0;
        var ui = new Form { Text=Name, Width=470, Height=130, StartPosition=FormStartPosition.CenterScreen, ControlBox=false, FormBorderStyle=FormBorderStyle.FixedDialog };
        ui.Controls.Add(new Label {Left=22, Top=16, Width=410, Text="Checking the package and installing the application…"});
        ui.Controls.Add(new ProgressBar {Left=22,Top=43,Width=406,Style=ProgressBarStyle.Marquee});
        int code=0;
        var worker = new BackgroundWorker();
        worker.DoWork += delegate { Install(); };
        worker.RunWorkerCompleted += (o,result) => {
            if (result.Error!=null) {
                code=1;
                MessageBox.Show("Setup could not finish.\n\n"+result.Error.Message+"\n\nYou can also use the portable ZIP.",Name,MessageBoxButtons.OK,MessageBoxIcon.Error);
            } else MessageBox.Show("Installation complete. Open "+Name+" from your desktop or Start menu.",Name);
            ui.Close();
        };
        ui.Shown += delegate { worker.RunWorkerAsync(); };
        Application.Run(ui);
        return code;
    }
}
