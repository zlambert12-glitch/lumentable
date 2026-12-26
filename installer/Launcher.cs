// Lumentable.exe: starts the Studio without a black console window.
//   --stop        closes a running Studio
//   --uninstall   removes the program, never the owner's Studio folder      (/quiet: no questions, no shortcuts or Windows entry touched)
using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;
[assembly: AssemblyTitle("Lumentable")]
[assembly: AssemblyProduct("Lumentable")]
[assembly: AssemblyVersion("0.2.0.0")]

static class Launcher {
  static bool Has(string[] args, string a) {
    return Array.IndexOf(args, a) >= 0;
  }
  static int Run(string here, string more, int wait) {
    string home = Path.Combine(here, "home.txt");
    ProcessStartInfo s = new ProcessStartInfo(Path.Combine(here, "node.exe"), "\"" + Path.Combine(here, "app", "server.cjs") + "\"" + more);
    s.UseShellExecute = false;
    s.CreateNoWindow = true;
    s.WorkingDirectory = here;
    if (File.Exists(home)) s.EnvironmentVariables["STUDIO_HOME"] = File.ReadAllText(home).Trim();
    using (Process p = Process.Start(s)) return !p.WaitForExit(wait) ? 0 : p.ExitCode;
  }
  [STAThread] static int Main(string[] args) {
    string here = AppDomain.CurrentDomain.BaseDirectory;
    bool quiet = Has(args, "/quiet");
    int at = Array.IndexOf(args, "--remove");
    if (at >= 0 && at + 1 < args.Length) return Remove(args[at + 1], quiet);
    if (Has(args, "--uninstall")) {
      if (!quiet && MessageBox.Show("Remove Lumentable from this PC?\n\nYour Studio folder with your projects, notes and messages is kept.", "Uninstall Lumentable", MessageBoxButtons.OKCancel, MessageBoxIcon.Question) != DialogResult.OK) return 0;
      try { // A program cannot remove itself, so a copy in the temporary folder does it.
        string copy = Path.Combine(Path.GetTempPath(), "studio-uninstall-" + Guid.NewGuid().ToString("N").Substring(0, 8) + ".exe");
        File.Copy(Path.Combine(here, "Lumentable.exe"), copy);
        Process.Start(new ProcessStartInfo(copy, "--remove \"" + here.TrimEnd('\\') + "\"" + (quiet ? " /quiet" : "")) {
          UseShellExecute = false, WorkingDirectory = Path.GetTempPath()
        });
        return 0;
      } catch (Exception e) {
        if (!quiet) MessageBox.Show("The Studio could not be removed. " + e.Message, "Uninstall Lumentable");
        return 1;
      }
    }
    try {
      if (Run(here, Has(args, "--stop") ? " --stop" : "", 6000) == 0) return 0;
    } catch (Exception) { }
    if (!Has(args, "--stop")) MessageBox.Show("The Studio could not start. Run its setup file again. Your own Studio folder is not touched by that.", "Lumentable");
    return 1;
  }
  // Takes away only what the setup file put there, by name. A folder that is not the Studio's is left alone.
  static int Remove(string dir, bool quiet) {
    try {
      string app = Path.Combine(dir, "app");
      if (!File.Exists(Path.Combine(app, "studio-app.txt"))) throw new Exception("It was not found in " + dir + ".");
      try {
        Run(dir, " --stop", 15000);
      } catch (Exception) { }
      foreach (string n in new[] { "node.exe", "cloudflared.exe", "Lumentable.exe", "GUIDE.txt", "home.txt" }) {
        string f = Path.Combine(dir, n);
        for (int i = 0; File.Exists(f); i++) try {
          File.Delete(f);
        } catch (Exception) {
          if (i > 20) throw new Exception("It is still working. Close it, turn off its phone website, wait a few minutes and try again.");
          Thread.Sleep(500);
        }
      }
      Directory.Delete(app, true);
      string law = Path.Combine(dir, "licenses");
      if (Directory.Exists(law)) Directory.Delete(law, true);
      if (Directory.GetFileSystemEntries(dir).Length == 0) Directory.Delete(dir);
      if (quiet) return 0;
      foreach (Environment.SpecialFolder f in new[] { Environment.SpecialFolder.DesktopDirectory, Environment.SpecialFolder.Programs }) try {
        File.Delete(Path.Combine(Environment.GetFolderPath(f), "Lumentable.lnk"));
      } catch (Exception) { }
      Registry.CurrentUser.DeleteSubKeyTree(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\Lumentable", false);
      MessageBox.Show("Lumentable is removed. Your Studio folder is still in your user folder.", "Uninstall Lumentable");
      return 0;
    } catch (Exception e) {
      if (!quiet) MessageBox.Show("The Studio could not be removed. " + e.Message, "Uninstall Lumentable");
      return 1;
    }
  }
}
