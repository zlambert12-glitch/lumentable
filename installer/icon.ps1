param($png,$ico)
Add-Type -AssemblyName System.Drawing
$b=New-Object Drawing.Bitmap 256,256;$g=[Drawing.Graphics]::FromImage($b);$g.SmoothingMode='AntiAlias'
$r=New-Object Drawing.Rectangle 0,0,256,256
$p=New-Object Drawing.Drawing2D.GraphicsPath;foreach($a in @(8,8,180),@(188,8,270),@(188,188,0),@(8,188,90)){$p.AddArc($a[0],$a[1],60,60,$a[2],90)};$p.CloseFigure()
$g.FillPath((New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(6,12,26))),$p)
$l=New-Object Drawing.Drawing2D.LinearGradientBrush $r,([Drawing.Color]::FromArgb(143,245,255)),([Drawing.Color]::FromArgb(183,155,255)),45
$g.DrawEllipse((New-Object Drawing.Pen $l,16),60,60,136,136)
$g.FillEllipse((New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(223,252,255))),105,105,46,46)
$g.Dispose();$b.Save($png,[Drawing.Imaging.ImageFormat]::Png)
$d=[IO.File]::ReadAllBytes($png);$m=New-Object IO.MemoryStream;$w=New-Object IO.BinaryWriter $m
$w.Write([uint16]0);$w.Write([uint16]1);$w.Write([uint16]1);$w.Write([byte]0);$w.Write([byte]0);$w.Write([byte]0);$w.Write([byte]0);$w.Write([uint16]1);$w.Write([uint16]32);$w.Write([uint32]$d.Length);$w.Write([uint32]22);$w.Write($d);$w.Flush()
[IO.File]::WriteAllBytes($ico,$m.ToArray())
