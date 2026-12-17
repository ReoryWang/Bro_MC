# MINEBRO

直接打开根目录的 index.html。分享项目时请保留整个目录。

| 路径 | 内容 |
| --- | --- |
| js/core.js、js/main.js | 画布基础、菜单、游戏主循环和结算 |
| texture/weapon、js/weapons.js | 剑贴图、伤害与测试初始装备 |
| js/steve.js、js/mobs.js、js/cave.js | 角色、怪物和矿洞 |
| js/drops.js、js/prep.js | 掉落、背包与备战 |
| js/shelter.js、js/save.js | 庇护所与存档 |
| css/ | 主界面、备战、庇护所样式 |
| texture/GUI、texture/Hall | 标志、界面与大厅 |
| texture/World | 通用方块和关卡材质 |
| texture/items/drops、texture/items/fallback | 正式掉落物贴图和备用图标 |
| example/ | 用户参考素材 |
| docs/ | [存档说明](docs/存档说明.md) 和预览图 |

脚本按 index.html 中的顺序加载。游戏图片路径相对 index.html，样式表中的图片路径相对 css 目录。
