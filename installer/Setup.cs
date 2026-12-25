// Lumentable Setup.exe: installs Lumentable for this Windows user only. It needs no administrator rights and downloads nothing.
//   /quiet            no window, no shortcuts, no entry in Installed apps, does not open the Studio
//   /dir:<folder>     where the program goes   (normally %LOCALAPPDATA%\Programs\Lumentable)
//   /data:<folder>    where the owner's Studio folder goes   (normally My Studio in the user folder)
//   /links:<folder>   puts the shortcut in this folder instead (used by the tests)
using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;
[assembly: AssemblyTitle("Lumentable Setup")]
[assembly: AssemblyProduct("Lumentable")]
[assembly: AssemblyDescription("Installs Lumentable")]
[assembly: AssemblyVersion(Setup.Version + ".0")]
[assembly: AssemblyFileVersion(Setup.Version + ".0")]

static class Setup {
  public const string Version = "0.1.0";
  static string Local {
    get {
      return Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
    }
  }
  public static bool Installed(string dir) {
    return File.Exists(Path.Combine(dir, "app", "studio-app.txt"));
  }
  public static void Install(string dir, string data, Action<int> progress) {
    dir = Path.GetFullPath(dir);
    string app = Path.Combine(dir, "app"), mark = Path.Combine(app, "studio-app.txt"), exe = Path.Combine(dir, "Lumentable.exe");
    if (Directory.Exists(app) && !File.Exists(mark)) throw new Exception("The folder " + dir + " holds something else. Nothing was changed.");
    if (File.Exists(mark) && File.Exists(exe)) {
      using (Process p = Process.Start(new ProcessStartInfo(exe, "--stop") { UseShellExecute = false })) p.WaitForExit(15000);
    }
    Directory.CreateDirectory(dir);
    // The programs are tried first. If the Studio is still running they are in use, and the old version stays whole.
    foreach (string n in new[] { "node.exe", "cloudflared.exe" }) {
      string f = Path.Combine(dir, n);
      for (int i = 0; File.Exists(f); i++) try {
        File.Delete(f);
      } catch (Exception) {
        if (i > 20) throw new Exception("The Studio is still working. Close it, turn off its phone website, wait a few minutes and try again.");
        Thread.Sleep(500);
      }
    }
    if (Directory.Exists(app)) Directory.Delete(app, true);
    string root = dir.TrimEnd('\\') + "\\";
    long all = 0, done = 0;
    byte[] part = new byte[262144];
    using (Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip")) using (ZipArchive z = new ZipArchive(s)) {
      foreach (ZipArchiveEntry e in z.Entries) all += e.Length;
      foreach (ZipArchiveEntry e in z.Entries) {
        string to = Path.GetFullPath(Path.Combine(dir, e.FullName));
        if (!to.StartsWith(root, StringComparison.OrdinalIgnoreCase)) throw new Exception("The setup file is damaged. Download it again.");
        if (e.FullName.EndsWith("/")) {
          Directory.CreateDirectory(to);
          continue;
        }
        Directory.CreateDirectory(Path.GetDirectoryName(to));
        using (Stream from = e.Open()) using (FileStream f = new FileStream(to, FileMode.Create)) for (int n; (n = from.Read(part, 0, part.Length)) > 0;) {
          f.Write(part, 0, n);
          done += n;
          if (progress != null) progress((int)(done * 100 / Math.Max(1, all)));
        }
      }
    }
    if (data != null) File.WriteAllText(Path.Combine(dir, "home.txt"), Path.GetFullPath(data));
  }
  public static void Shortcut(string folder, string exe) {
    Type t = Type.GetTypeFromProgID("WScript.Shell");
    object shell = Activator.CreateInstance(t), link = t.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { Path.Combine(folder, "Lumentable.lnk") });
    Type l = link.GetType();
    l.InvokeMember("TargetPath", BindingFlags.SetProperty, null, link, new object[] { exe });
    l.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, link, new object[] { Path.GetDirectoryName(exe) });
    l.InvokeMember("Save", BindingFlags.InvokeMethod, null, link, null);
  }
  // Shows the Studio under Windows Settings > Apps > Installed apps, for this user, with a working Uninstall.
  public static void Register(string dir) {
    using (RegistryKey k = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\Lumentable")) {
      string exe = Path.Combine(dir, "Lumentable.exe");
      k.SetValue("DisplayName", "Lumentable (early test)");
      k.SetValue("DisplayVersion", Version);
      k.SetValue("Publisher", "Lumentable");
      k.SetValue("DisplayIcon", exe);
      k.SetValue("InstallLocation", dir);
      k.SetValue("UninstallString", "\"" + exe + "\" --uninstall");
      k.SetValue("NoModify", 1);
      k.SetValue("NoRepair", 1);
      k.SetValue("EstimatedSize", 160000);
    }
  }
  [STAThread] static int Main(string[] args) {
    string dir = Path.Combine(Local, "Programs", "Lumentable"), data = null, links = null;
    bool quiet = false; // quiet: no window
    foreach (string a in args) {
      if (a == "/quiet") quiet = true;
      else if (a.StartsWith("/dir:")) dir = a.Substring(5);
      else if (a.StartsWith("/data:")) data = a.Substring(6);
      else if (a.StartsWith("/links:")) links = a.Substring(7);
    }
#if PREVIEW
    // Only in the test build: draws each state of the window into a picture. Nothing is shown or installed.
    foreach (float k in new[] { 1f, 1.5f }) foreach (string s in new[] { "ready", "update", "busy", "failed" }) using (SetupWindow w = new SetupWindow(dir, data, k)) w.Picture(s, Path.Combine(args[0], "installer-" + s + (k > 1 ? "-150" : "") + ".png"));
    return 0;
#else
    if (quiet) {
      try {
        Install(dir, data, null);
        if (links != null) Shortcut(links, Path.Combine(Path.GetFullPath(dir), "Lumentable.exe"));
        return 0;
      } catch (Exception e) {
        Console.Error.WriteLine(e.Message);
        return 1;
      }
    }
    Application.EnableVisualStyles();
    Application.SetCompatibleTextRenderingDefault(false);
    float scale;
    using (Graphics g = Graphics.FromHwnd(IntPtr.Zero)) scale = g.DpiX / 96f;
    Application.Run(new SetupWindow(dir, data, scale));
    return 0;
#endif
  }
}
class RoundButton : Button {
  public bool Filled = true;
  bool over;
  public RoundButton() {
    SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.SupportsTransparentBackColor, true);
    BackColor = Color.Transparent;
    Cursor = Cursors.Hand;
  }
  protected override void OnMouseEnter(EventArgs e) {
    over = true;
    Invalidate();
    base.OnMouseEnter(e);
  }
  protected override void OnMouseLeave(EventArgs e) {
    over = false;
    Invalidate();
    base.OnMouseLeave(e);
  }
  protected override void OnPaint(PaintEventArgs e) {
    base.OnPaintBackground(e);
    Draw(e.Graphics);
  }
  public void Draw(Graphics g) {
    g.SmoothingMode = SmoothingMode.AntiAlias;
    Color ink = Color.FromArgb(143, 171, 200);
    if (Filled) {
      ink = Color.FromArgb(4, 19, 28);
      using (GraphicsPath p = SetupWindow.Pill(new RectangleF(3, 3, Width - 7, Height - 7))) {
        using (SolidBrush b = new SolidBrush(over ? Color.FromArgb(143, 245, 255) : Color.FromArgb(67, 232, 255))) g.FillPath(b, p);
        if (Focused && ShowFocusCues) using (Pen q = new Pen(Color.White, 2)) g.DrawPath(q, p);
      }
    } else if (over || Focused && ShowFocusCues) ink = Color.White;
    g.TextRenderingHint = TextRenderingHint.AntiAlias;
    using (StringFormat f = new StringFormat(StringFormat.GenericTypographic) { Alignment = StringAlignment.Center, LineAlignment = StringAlignment.Center }) using (SolidBrush b = new SolidBrush(ink)) g.DrawString(Text, Font, b, new RectangleF(0, 0, Width, Height), f);
  }
}
class SetupWindow : Form {
  readonly string dir, data;
  readonly float k;
  readonly RoundButton go = new RoundButton(), shut = new RoundButton();
  string state = "ready", note = "";
  int percent;
  readonly Color back = Color.FromArgb(5, 9, 20), light = Color.FromArgb(67, 232, 255);
  [DllImport("user32.dll")] static extern bool ReleaseCapture();
  [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr h, int m, IntPtr w, IntPtr l);
  int S(float n) {
    return (int)Math.Round(n * k);
  }
  Font F(string name, float px) {
    return new Font(name, px * k, FontStyle.Regular, GraphicsUnit.Pixel);
  }
  public static GraphicsPath Pill(RectangleF r) {
    GraphicsPath p = new GraphicsPath();
    float d = r.Height;
    p.AddArc(r.X, r.Y, d, d, 90, 180);
    p.AddArc(r.Right - d, r.Y, d, d, 270, 180);
    p.CloseFigure();
    return p;
  }
  public SetupWindow(string dir, string data, float k) {
    this.dir = dir;
    this.data = data;
    this.k = k;
    Text = "Lumentable Setup";
    AutoScaleMode = AutoScaleMode.None;
    FormBorderStyle = FormBorderStyle.None;
    StartPosition = FormStartPosition.CenterScreen;
    ClientSize = new Size(S(560), S(400));
    BackColor = back;
    DoubleBuffered = true;
    try {
      Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
    } catch (Exception) { }
    go.Bounds = new Rectangle(S(170), S(282), S(220), S(54));
    go.Font = F("Segoe UI Semibold", 17);
    go.Click += delegate {
      Begin();
    };
    shut.Filled = false;
    shut.Text = "\u00d7";
    shut.AccessibleName = "Close";
    shut.Font = F("Segoe UI", 24);
    shut.Bounds = new Rectangle(S(512), S(8), S(40), S(36));
    shut.Click += delegate {
      Close();
    };
    Controls.Add(go);
    Controls.Add(shut);
    AcceptButton = go;
    Show(Setup.Installed(dir) ? "update" : "ready", "");
    MouseDown += (s, e) => {
      if (e.Button == MouseButtons.Left) {
        ReleaseCapture();
        SendMessage(Handle, 0xA1, (IntPtr)2, IntPtr.Zero);
      }
    };
    KeyPreview = true;
    KeyDown += (s, e) => {
      if (e.KeyCode == Keys.Escape) Close();
    };
    FormClosing += (s, e) => {
      if (state == "busy") e.Cancel = true;
    }; // half an install would not start
  }
  void Show(string s, string words) {
    state = s;
    note = words;
    go.Visible = s != "busy";
    shut.Visible = s != "busy";
    go.Text = s == "ready" ? "Install" : s == "update" ? "Update" : "Try again";
    Invalidate();
  }
  void Begin() {
    percent = 0;
    Show("busy", "");
    Thread t = new Thread(() => {
      Exception bad = null;
      try {
        Setup.Install(dir, data, n => {
          if (n != percent) {
            percent = n;
            BeginInvoke((Action)Invalidate);
          }
        });
      } catch (Exception e) { bad = e; }
      BeginInvoke((Action)(() => {
        if (bad != null) {
          Show("failed", bad.Message);
          return;
        }
        string exe = Path.Combine(Path.GetFullPath(dir), "Lumentable.exe");
        foreach (Environment.SpecialFolder f in new[] { Environment.SpecialFolder.DesktopDirectory, Environment.SpecialFolder.Programs }) try {
          Setup.Shortcut(Environment.GetFolderPath(f), exe);
        } catch (Exception) { }
        try {
          Setup.Register(Path.GetFullPath(dir));
        } catch (Exception) { }
        try {
          Process.Start(new ProcessStartInfo(exe) { UseShellExecute = false });
        } catch (Exception) {
          Show("failed", "The Studio is installed but did not open. Open Lumentable from the Start menu.");
          return;
        }
        state = "done";
        Close();
      }));
    });
    t.IsBackground = true;
    t.Start();
  }
  protected override void OnPaint(PaintEventArgs e) {
    Graphics g = e.Graphics;
    g.SmoothingMode = SmoothingMode.AntiAlias;
    g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;
    int w = ClientSize.Width, h = ClientSize.Height;
    using (GraphicsPath p = new GraphicsPath()) {
      p.AddEllipse(-S(80), -S(210), w + S(160), S(560));
      using (PathGradientBrush b = new PathGradientBrush(p)) {
        b.CenterColor = Color.FromArgb(14, 42, 78);
        b.SurroundColors = new[] { back };
        g.FillPath(b, p);
      }
    }
    using (Pen p = new Pen(Color.FromArgb(90, light))) g.DrawRectangle(p, 0, 0, w - 1, h - 1);
    RectangleF ring = new RectangleF(S(248), S(52), S(64), S(64));
    for (int i = 5; i > 0; i--) using (Pen p = new Pen(Color.FromArgb(13, light), S(5 + i * 5))) g.DrawEllipse(p, ring);
    using (LinearGradientBrush b = new LinearGradientBrush(ring, Color.FromArgb(143, 245, 255), Color.FromArgb(183, 155, 255), 45f)) using (Pen p = new Pen(b, S(5))) g.DrawEllipse(p, ring);
    using (SolidBrush b = new SolidBrush(Color.FromArgb(223, 252, 255))) g.FillEllipse(b, S(270), S(74), S(20), S(20));
    Say(g, state == "busy" ? "Installing Lumentable" : state == "failed" ? "That did not work" : state == "update" ? "Update Lumentable" : "Lumentable", "Segoe UI Light", 32, 142, 50, Color.FromArgb(240, 250, 255));
    Say(g, state == "busy" ? "It opens by itself when it is ready." : state == "failed" ? note : state == "update" ? "Your projects, notes and settings stay as they are." : "Your projects and your AI assistants, on your own PC.", "Segoe UI", 16, 196, 74, state == "failed" ? Color.FromArgb(255, 185, 168) : Color.FromArgb(169, 194, 220));
    if (state == "busy") {
      RectangleF line = new RectangleF(S(130), S(300), S(300), S(4));
      using (GraphicsPath p = Pill(line)) using (SolidBrush b = new SolidBrush(Color.FromArgb(38, 62, 88))) g.FillPath(b, p);
      float full = Math.Max(S(5), line.Width * percent / 100f);
      for (int i = 4; i > 0; i--) using (GraphicsPath p = Pill(new RectangleF(line.X - i * 2, line.Y - i * 2, full + i * 4, line.Height + i * 4))) using (SolidBrush b = new SolidBrush(Color.FromArgb(18, light))) g.FillPath(b, p);
      using (GraphicsPath p = Pill(new RectangleF(line.X, line.Y, full, line.Height))) using (SolidBrush b = new SolidBrush(light)) g.FillPath(b, p);
      Say(g, percent + "%", "Segoe UI", 14, 318, 26, Color.FromArgb(143, 171, 200));
    } else if (state != "failed") Say(g, "Early test version 0.1.0. No administrator rights needed.", "Segoe UI", 13, 348, 24, Color.FromArgb(143, 171, 200));
  }
  void Say(Graphics g, string t, string font, float px, float y, float height, Color c) {
    using (Font f = F(font, px)) TextRenderer.DrawText(g, t, f, new Rectangle(S(50), S(y), S(460), S(height)), c, TextFormatFlags.HorizontalCenter | TextFormatFlags.Top | TextFormatFlags.WordBreak);
  }
#if PREVIEW
  public void Picture(string s, string file) {
    percent = 62;
    Show(s, "The Studio is still working. Close it, turn off its phone website, wait a few minutes and try again.");
    using (Bitmap b = new Bitmap(ClientSize.Width, ClientSize.Height)) {
      DrawToBitmap(b, new Rectangle(Point.Empty, ClientSize));
      if (s != "busy") foreach (RoundButton c in new[] { go, shut }) using (Bitmap q = new Bitmap(c.Width, c.Height, System.Drawing.Imaging.PixelFormat.Format24bppRgb)) {
        using (Graphics g = Graphics.FromImage(q)) {
          g.Clear(back);
          c.Draw(g);
        }
        using (Graphics g = Graphics.FromImage(b)) g.DrawImage(q, c.Location);
      }
      b.Save(file, System.Drawing.Imaging.ImageFormat.Png);
    }
  }
#endif
}
