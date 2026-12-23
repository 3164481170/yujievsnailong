# 雨姐大战奶蛙 — 格斗游戏 MVP 素材包

目标：用这套素材跑通第一版可玩 MVP（横版 2D 格斗，单机打 AI 即可），验证手感后再决定后期开发。建议单文件 HTML + Canvas，离线可开。

## 素材清单
- characters/yujie/ 雨姐 12 张透明 PNG 关键姿势：idle walk jump crouch light_punch heavy_punch light_kick heavy_kick block hit knockdown win（朝右，镜像翻转可朝左）
- characters/yujie/ultimate_bigfoot_reference.jpg 雨姐终结技参考：抱胸后仰、透视大脚踹（大招时把 heavy_kick 放大/拉伸模拟大脚，或用此图做大招特写）
- characters/naiwa/ 奶蛙 12 张透明 PNG，同上命名（朝左）
- characters/*_sprite_sheet.webp 两人原始姿势表（绿幕版，备用切图）
- stage/arena_background.webp 擂台背景 2048x1152
- ui/ui_sheet.webp UI 素材表：血条、计时器、能量槽、FIGHT!/K.O.! 字样、打击火花、绿光气场、尘土（黑底，需抠图或用混合模式；血条能量槽也可代码绘制）
- audio/yujie/yujie-daipai-sfx.wav 雨姐攻击语音「带派不？老铁！」出招时播放
- audio/naiwa/naiwa-jp-01..12.wav 奶蛙日语语音小段：一次攻击只播一小段（一个词），轮换使用，不要连放长段
- audio/naiwa/naiwa-voice-sfx.wav 奶蛙笑声；naiwa-laugh-sfx.wav 哈哈大笑（胜利/嘲讽时用，倒地后不要播奶蛙语音）

## MVP 玩法要求
- 1280x720 横版，顶部双方血条+中间计时器（99 秒），底部能量槽，血条旁名字「雨姐」「奶蛙」
- 玩家可选雨姐或奶蛙，另一方 AI；或双人同键盘
- 移动：左右走、跳、蹲；攻击：轻拳/重拳/轻脚/重脚；格挡：后退或专用键；能量满放大招（雨姐大脚踹、奶蛙绿光冲撞）
- 判定：攻击命中扣血+击退+受击硬直+打击火花；格挡减伤；连招计数显示（3 HITS!）
- 语音严格贴合出招：谁出招谁出声，挨打不播攻击语音，K.O. 倒地后停止倒地者语音
- 开场 FIGHT!，血条空 K.O.!，胜者 win 姿势，可重开一局
- 动画用关键姿势图+位移/缩放/残影演动作，不要求逐帧动画
