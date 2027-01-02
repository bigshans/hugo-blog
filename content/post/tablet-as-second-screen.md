---
title: "把平板变成 Linux 的第二块屏幕"
date: 2027-01-02T21:26:00+08:00
draft: false
tags:
  - Linux
  - Sunshine
  - Moonlight
  - Wayland
categories:
  - Linux
---

手边有一台老的联想平板。最近赋闲在家，百无聊赖，就想着有没有办法物尽其用。一开始我想到了最近很火的 `droidmony` ，由于联想平板本身的系统就是一坨，套个壳子跑鸿蒙不知道体验会不会好很多。然而实际上根本不行。这台平板太老了，鸿蒙的固件不适配 CPU ，根本跑不起来。于是，只好把它当作我 Linux 的副屏。

最初的办法就是虚拟一块屏幕，然后走 VNC ，然而 VNC 体验太差，最后选择换到 Sunshine + Moonlight 。借助 AI 神力，完成了这一切。

## VNC 失败的探索

KDE 的 `krfb-virtualmonitor`，能在 KWin 里凭空开一块虚拟屏。创建好后，再通过 VNC 共享出去，鼠标在屏幕上展示一卡一卡的。

我先怀疑是网络。我让 AI 帮我检查了一下，AI 说可能是走了 tailscale 的子路由。但把 `accept-routes` 关掉以后，平板到主机直连，延迟只有三四毫秒，可画面还是卡。

于是怀疑是分辨率，1600×1000 下大约每秒七帧，降到 1280×800 也还是七帧。说明跟，分辨率没有关系。说实话，都走的局域网了，还这个效果，基本上没法指望了。

## 换到 Sunshine + Moonlight

既然 VNC 不行，那就上 Sunshine + Moonlight。Sunshine 负责抓屏和硬件编码，Moonlight 负责解码和显示。这套方案我在我的另外一台电脑上试过，质量有保障。

Sunshine 我之前就装好了，然后把 Sunshine 配成用户级 systemd 服务。凭据用 `/usr/bin/sunshine --creds <用户名> <密码>` 重新设一遍，之后就能从 `https://localhost:47990` 进入管理界面。平板那边的客户端，额外下了 Moonlight ，再 adb 安装上去。

配对走的是 Sunshine 的网页接口：先在 Moonlight 里添加主机，拿到四位数 PIN，再 `POST` 到管理界面的 `/api/pin`。这里踩过一个坑：如果上一次连接失败留下了“正在串流”的幽灵状态，Moonlight 点应用时会弹出“退出当前游戏并开始这个游戏”，怎么点都进不去；把 Sunshine 服务重启一遍、清掉残留会话，再用 `am force-stop com.limelight` 杀掉客户端重来就好了。

## 虚拟屏与 KWin

我想要的是一块扩展屏，不是主屏的镜像。物理显示器还占着主输出，Sunshine 默认的 KMS 抓屏也只能看到它。于是先加载内核自带的 `vkms` 模块，让系统凭空多出一个 DRM 设备，KWin 随即把它识别为输出 `Virtual-1`，`kscreen-doctor` 可以把它设成 1920×1200，摆在主屏右侧。

接下来是第一个真正的坑。Sunshine 默认的 `capture = kms` 去抓 `Virtual-1` 的帧缓冲，日志里分辨率读得没错，画面却是全黑，GL 那边一直刷 `graphics.cpp:794` 的 502 错误。换成 `capture = kwin`，让它通过 KWin 自己的 ScreenCast 接口取流，图像才正常出来。日志里还会看到 `Failed to gain CAP_SYS_ADMIN` 和 CUDA 格式不支持之类的报错，那些反而不用管。最终 `~/.config/sunshine/sunshine.conf` 里只留了几行：

```ini
output_name = Virtual-1
capture = kwin
encoder = nvenc
hevc_mode = 2
stream_audio = disabled
```

## 分辨率、缩放与触屏

平板是 2000×1200 的屏幕，骁龙 662 的芯片，硬件解码器只吃 1080p30 或 720p60，填 2000×1200 或者 1080p60 都会在解码器初始化时报 `Set Resolution failed`，Moonlight 那边只给一句笼统的“连接错误”。把帧率降到 30 FPS 之后 1080p 就能连了，代价是画面没那么跟手，但远程桌面够用。

但视觉上字太小，字太小的问题不是靠改 Moonlight 分辨率解决的，而是在 KWin 这边把 `Virtual-1` 的缩放调成 1.5：物理分辨率仍是 1920×1200，逻辑分辨率变成 1280×800，界面元素自然放大。Moonlight 设置里再勾上“将画面拉伸至全屏”，平板上就没有黑边了。

触屏一开始是没有的，只是手动模拟鼠标移动，体验太差了。Moonlight 默认把触屏当成触控板，移动的是相对坐标；就算关了它，Sunshine 的虚拟触摸屏在 KWin 里也没有绑定输出，坐标按整个桌面算，点下去全落到主屏上。前者在 Moonlight 的输入设置里取消勾选即可；后者得通过 D-Bus 把 `libvirtualhid Touchscreen` 这个设备的 `outputName` 设成 `Virtual-1`，KWin 会把它写进 `kcminputrc` 记住。改完以后手指点哪里，光标就落在哪里。

## 声音留在本机

整个一套折腾好后，你会发现声音从平板上出来了。Sunshine 文档里正好有 `stream_audio = disabled` 这个选项，注释说它适合“把无头显示器当第二块屏幕”的场景。加上以后，Sunshine 不再创建私有的音频 sink，串流里没有音频流，主机上的音乐和视频照常从本机音箱出来，平板只负责画面。

## 一点后续

最后，AI 了两个开机脚本：一个让 `vkms` 自动加载，一个在登录后设置虚拟屏分辨率、缩放并把触屏绑过去。Sunshine 服务也设成了开机自启。这样理论上即使不接物理显示器，只要进到图形会话，虚拟屏和串流链路就能自己立起来。

折腾下来的效果还是很不错的，现在有了 AI ，很多原本没有头绪的事情做起来就很方便了。
