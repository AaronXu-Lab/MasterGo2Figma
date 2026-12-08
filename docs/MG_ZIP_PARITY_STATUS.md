# MG / ZIP 导入一致性状态

最后更新：2026-10-27（1027 新ZIP实际校验通过，保留已披露缺字体与像素取整例外）

## 2026-10-27 · 测试集 1027：接收端修复已验证，待用户验收

私有 MG、v2 ZIP、哈希、51张原生PNG与本轮诊断保存在 Downloads/测试集 1027，未入库。
[Figma 对比文件](https://www.figma.com/design/ngX2aMUYtMT9YGeiX0R1eW)保留初始
MG `3:2`、ZIP `3:7699`、原生 image `3:15399`。源唯一「页面 1」、51根层、6083记录。
图片覆盖、顺序、坐标、自然尺寸与无后代结构51/51通过；第51张逻辑高度1365.50146484375，
原生PNG1366，原生SVG证实顶左边界，保留约0.5px像素取整例外。MasterGo已安全退出。

本轮接收端修复：

- ZIP64逐图片大小哨兵被误读，150MB归档产生约21GB错误切片；UI/Node现在共享边界校验
  读取器。263条成员的大小与SHA256全部匹配Python zipfile，读取约14ms/RSS190MB。
- 符号字体族丢失字号、连字符样式被截断、family-only PostScript误切，以及短中文样式匹配。
  金额＋10000由错误22px恢复90px；缺少真实字重仍保留缺字报告。
- 新蒙版类型与4条自身绘制标记；MG弹窗白底及启动图轮廓裁剪。旧ZIP缺isMaskOutline，
  不以接收端猜测掩盖，记录发送端候选。
- 布尔内轮廓端点相差0.000059px却无闭合region，导致两个关闭圆环变实心；只在布尔组合
  阶段补闭合边/region，保留原顶点与可编辑结构。
- 阴影07混合模式3处、矩形底部圆角顺序5处、零高度渐变细线16处。

自动化：186/186 Node测试通过，两端构建通过，git diff --check通过。当前样本
6083/6083，missing/extra/type/parent/index/child-order/geometry/transform/effects/text/
vector-network全部0；font103、paint8（CROP单位变换的省略/显式写法）、deep28933，compare
仍退出1。deep主要是null尺寸限制/默认布局；不能据此声称完全一致。
0806独立工作树A/B具名计数均不变；deep1274→1284仅新增10条旧ZIP未携带的maskType，
额外库依赖中同类10条记录也只新增该字段。其余历史主fixture本地缺失，未声称已回归。

最终实际导入MG `8:37031`（页面 1_mg_修复1027）与ZIP `8:44731`（页面 1_zip_修复1027）
均明确成功1页/6083记录；各51根层、6078场景节点、981文本，根层几何相对初始ZIP无偏差。
插件与真实节点前缀均确认两页各738缺字体（MG原832、ZIP原885）。font-exceptions.csv包含
全部1476条节点链接和所需字体；Source Han Sans CN缺失引起9:41 AM换行，★風雲等缺失保留
字形/粗细差异，未擅自选近似字重。

最终102张逐区截图（0.35倍）及13张三联图全部检查，小图标45补2.5倍取图。MG启动图与
白色弹窗底板恢复；两页的关闭圆环、16条渐变细线恢复；金额90px、矩形非对称底角已核验。
visual/hotspots-before-after.jpg保留前后证据。两条中间页8:21631/8:29331已清理，初始三页和
最终两页保留；诊断临时修改已恢复。上述实际导入与截图来自发送端续作前的资产，待用户验收，
不称完全一致。旧ZIP启动图9/10缺蒙版类型、第22区规则文本缺编号语义；真实缺失字体与
第51张像素取整仍保留。

### 发送端续作：实现与自动化完成，新ZIP实际校验通过

用户已确认继续补蒙版导出和调查列表编号。本节更正前轮“现有MasterGo类型声明没有列表字段”
的判断：已安装公开类型与[官方TextNode文档](https://developers.mastergo.com/apis/textNode.html)
均有 `listStyles`，并明确分段样式与列表范围按Unicode码点计数。

- 普通序列化及fallback均导出 `blend.maskType`：显式 `isMaskOutline=true` → VECTOR，
  false → ALPHA；属性缺失、读取失败或非布尔值时省略，不猜测。既有 `maskRendersFill` 逻辑保留。
  映射依据[MasterGo蒙版API](https://developers.mastergo.com/apis/rectangleNode.html)。
- v2新增可选 `props.textListRanges[]`：`start/end` 是UTF-16半开区间，`type` 是
  ORDERED/UNORDERED/NONE，`indentation` 是0–4层级，分别来自公开列表type与level。
  仅在有效ORDERED元数据覆盖段首时去掉已观察到的U+F0010，未知私有字符保留；不凭字符猜编号。
  BULLETED映射UNORDERED；无列表的显式NONE可清除实例继承的列表格式。
- 同步将新导出 `styledTextSegments` 从码点换为删除标记后的UTF-16范围，附加
  `textRangeUnit="UTF16"`；旧ZIP无该字段时仍沿用完整覆盖范围的兼容推断。
  普通文字和实例后代使用[Figma原生列表API](https://developers.figma.com/docs/plugins/api/TextSublayer/)，
  混合字号列表保持一个文本节点，避免逐行拆分使编号从1重启。
- 本轮197/197 Node测试通过，两端完整构建通过，产物位于原仓库。
  回归覆盖alpha/vector与fallback、旧ZIP、七段列表、emoji、混合字号、缩进、NONE、空段、
  无效范围及可选setter失败。未更改本轮原生MG列表解码，未重跑无关fixture比较。
- 上述代码交付时尚待手测；随后用户完成原生新ZIP导出与Figma导入，明确委托agent校验，
  实际结果如下。原生MG及旧ZIP不会自动补出缺失列表元数据。

用户手测清单及构建摘要保存在本批次 `sender-manual-test.md` / `sender-verification.json`。
Agent没有重开MasterGo、重复导出或重新导入；只核实用户已完成的新资产与新增页。

#### 用户重新导出/导入后的实际校验

新包 `mastergo2figma-partial-pages-2026-10-28T01-24-34-415Z.zip`（UTC文件名，对应10月27日EDT），
158501167字节，仍为同一documentId、唯一页面、6083记录。新旧记录ID集合相同，259张图片
逐张SHA256完全相同。全部1620处记录字段差异仅为511条maskType、981条textListRanges、
121条textRangeUnit、两处含emoji的文本共6个范围边界、规则文本删除7个U+F0010；没有record级变更。
121个混合文本节点的码点→UTF-16映射均独立检查通过。

[新ZIP页](https://www.figma.com/design/ngX2aMUYtMT9YGeiX0R1eW?node-id=65-52431)
为 `页面 1_zip_修复1027_2`：51根层、6078场景节点、981文本、511个蒙版。
全部51根层的结构及几何签名与前轮ZIP页相同；外观签名变化仅来自预期maskType，
排除该字段后51/51一致。文字属性仅第22区正文去标记，其他根层一致。

启动图9 `65:54041`、10 `65:54088`恢复轮廓蒙版和原生色彩，泛白消失；
规则 `65:55330` 的7段均为原生ORDERED，内容141个UTF-16单元且无私有标记，实际显示连续1–7。
51张新截图与原生PNG、旧ZIP组成13张三联图，全部检查；小图标45补2.5倍，图片51的自然边界例外保留。
桌面Figma也确认启动图颜色、原生编号及规则文本实际使用Inter Regular 26替代缺失的Source Han Sans CN。

新页仍有738个缺字体文本、21种family/style组合，节点前缀/对应路径与前轮一致；
`sender-review/new-font-exceptions.csv`保存全部新节点链接。字体字形/粗细和换行差异未消失，
不称像素完全一致。此样本实际覆盖一级有序列表及NONE，未把单元测试当成嵌套/无序列表实机覆盖。

完整证据位于本批次 `sender-review/`，包括新ZIP身份与字段比较、实际节点摘要、13张三联图、
桌面截图、列表逐段属性与字体清单。本轮未改功能代码，沿用上轮197测试与两端构建结果；
本轮只执行取证与文档检查。技术结论为本次ZIP蒙版/列表修复通过，无未解释的新退化。

## 2026-10-09 · 导出055：已验收，导出端优化延期

私有配对 MG、ZIP、75 张原生 PNG 及逐轮证据保存在 Downloads/测试集 1009，未加入仓库。
[Figma 对比文件](https://www.figma.com/design/4Bt7IXwG9iWmWD0NrnkuLi)保留原始 MG/ZIP；
最终 MG `2:10289`、ZIP `2:13787`、原生 image `2:7021`。真实插件两路径均成功导入
1 页/3017 记录，各 75 根层。image 覆盖和位置/尺寸/旋转已核验，首张长图纹理被 Figma
降采样，完整 1920×7555 PNG 保留。整页 75 组原生/MG/ZIP 联系表及雷达图修复前后已保存。

修复原生字体条目名称过滤器拒绝下划线（HarmonyOS_Sans_SC），恢复 13 条含依赖的字号
及样式；computed 字体条目仅有百分比缓存而没有显式高度标记时恢复 AUTO，影响 25 条。
雷达图标签由错误 16px 恢复 10px。未修改发送端算法。

- Node 测试 153/153，两端构建通过；0806 成对 fixture 比较 JSON 与修复前完全相同。
- 本轮 actual/expected 3025/3017，missing0、extra8（3 个临时外部母版子树）。
  type/parent/index/child-order/effects/text/vector-network 均0；geometry1、transform1、
  font34（等价家族名）、paint2、deep15495（原15719）。compare 仍退出1，不声明完全一致。
- 插件报告 MG444、ZIP442 缺字体；关闭 API 默认隐藏实例过滤后，最终画布两页均442个
  缺字体文本，主要是 HarmonyOS Sans SC、Microsoft YaHei、STHupo。雷达图 CCC 仍因替代
  字体换行。初始 API 433 的计数未包含隐藏实例后代，不能误判9个文本丢失。
- 隐藏折线图的 `19:16549` 横向实例：MG继承 AUTO 后实际高度17，ZIP固定1。
  数字/Line 后代存在，祖先 visible=false；保留隐藏布局残差，不猜测覆盖。
- 两枚箭头 `19:14543` / `19:14652` 源原生 PNG 为金色，MG/ZIP仍为蓝色。
  MG保留hue=1，但Figma ImageFilters没有hue；ZIP paint丢失filters且image-003.png
  自身为蓝色，不能用ZIP拟合原生颜色。候选为原生烘焙不支持的图片调整、保留支持的
  参数及变换；用户本轮选择延期，未实施。将来获准实施后交用户手动重新导出和导入验证。

2026-10-09 用户确认“这次效果可以接受”，接受已披露例外；本批次已验收，导出端优化延期。
MasterGo 已于取证完成后退出，后续未重开；不声明像素完全一致。

## 2026-10-01 · 测试 1001 2：接收端修复完成，待用户验收

私有资产与逐轮记录保存在 Downloads/测试集 1001，未提交仓库。
[Figma 对比文件](https://www.figma.com/design/U89TatUYkotExLhdDGrFKh)保留原始MG/ZIP基准与原生image。
最终真实导入页MG `12:10604`、ZIP `12:12199`，各27根层、1325层。
image `2:2971`：27张原生PNG，7层原生视口、9层主体/阴影、11层原生SVG边界核验；
自然尺寸与烘焙旋转保持，Figma坐标误差最大0.000119，整页已截图对照。

本轮修复字体列表/glyph索引、色段与旧ZIP完整styled ranges的UTF-16边界；
嵌套Group收尾偏移；变量alias覆盖过时颜色缓存；显式空文字与实例空字符串覆盖；
原生拉伸图片的CROP identity映射；纵轴主导斜向径向渐变的像素正交轴。
搜索按钮从错误(967,104)恢复(1387,424)，tooltip/title恢复黑色，空实例不再出现Input，
拉伸Logo与径向描边恢复。未改发送端算法。

- actual/expected 1553/1325，missing0、extra228（51个libraryMaster依赖子树）。
- type/parent/index/child-order/effects均0；geometry17、transform7、text0、font2、paint23。
- deep8011，compare仍退出1。径向修正增加与错误ZIP矩阵的差异；不能以具名计数或默认值差异声明完全一致。
- 144/144测试通过，两端构建通过；旧汇总fixture1631条完整解码记录与修复前工作树快照逐条相同。
- 实际插件仍报MG251、ZIP327缺字体文本：Segoe UI（Regular/Semibold/Bold）、
  Alimama ShuHeiTi Bold、Alibaba PuHuiTi 3.0 75 SemiBold，未擅自替换或安装字体。
- 其他已定位残差：Figma原生图片filters没有hue（源8个paint）；ZIP丢CROP变换，
  部分背景及裁切图失真；ZIP斜向径向矩阵错误。导出端候选是保留imageTransform/拉伸、
  原生径向几何和必要时原生烘焙不支持的图片调整；待用户确认后实施。

本节表示当前接收端实现与实际对照完成，**不是完全一致或用户已验收**。

## 2026-10-01 · 测试 0930：1 px 容器

输入是 Downloads 中同批次 `测试 0930-20261001-000157.mg` 与
`mastergo2figma-测试 0930-20261001-000157.zip`；私有样本未加入仓库。
最终真实插件验证页：[页面 1_mg_1px修复验证](https://www.figma.com/design/qRsrYC817PAsXOBH7PXmMP/?node-id=1-12)。
保留原始 `_mg` / `_zip` 页。用户跳过 `_image`，本次以 ZIP 结构和实际导入尺寸验收，
没有宣称 MasterGo 原生图片或像素级验收通过。

- 结构：4/4 records，missing/extra 均 0，geometry **2→0**，deep-prop **24→22**。
- 剩余 22 项全部为既有默认值表达差异：min/max 未设置 16 项、layoutWrap 3 项、
  counterAxisSpacing 3 项。比较器仍非零退出，其余具名项均为 0。
- 实际新构建导入成功 **1 页 / 4 图层**。组件 `1:15`、实例 `1:16` 均为 **354×1**，
  位置分别为 (16,88)、(16,111)，底边描边均 0.5；父容器仍为 370×155。
  分隔线重新显示，实例类型保留。旧 MG 基准页仍为导入前状态。
- 仍有 1 个 HarmonyOS Sans Regular 字体缺失提示；文本回退宽度 318，与 ZIP
  导入相同，源 ZIP 文本宽度 316。本轮未修改字体处理。
- Node 测试 **119/119**，两端构建成功。无 ZIP 的三个现存 fixture：插件测试 汇总
  1631、日常需求 647、地面站设计草稿 47236 条记录；页列表、记录数、ID SHA-256
  和全部 layout 前后相同。历史 0920/0929 成对样本当前仓库不存在，未重跑其 compare。

## 2026-09-29 · 新版 ZIP 圆角复验完成

用户手动重新导出的 `mastergo2figma-partial-pages-2026-09-29T04-12-52-928Z.zip`
含 1691 条记录，135 条带原生 `arcSvgMarkup`。接收端消费其中 128 条：要求视口与
节点尺寸一致、无节点透明度/效果烘焙、矩阵为轴向单位变换；其余 7 条透明度节点沿用
原有 ellipse 还原。16 条圆角圆弧均覆盖。SVG 内部反向抵消宿主已烘焙的镜像，再由
常规属性还原节点变换；保留完整尺寸透明 Frame 与可编辑路径，避免重复填充、描边和裁切。
带 padding、旋转、效果或图片的 SVG 不进入此路径，旧 ZIP 与原生 MG 路径不受影响。

使用新构建真实导入成功 **1 页 / 1691 图层**；12 个根的坐标与逻辑尺寸均匹配源数据。
最终页：[`只有这个页面有内容_zip_0929圆角修复验证`](https://www.figma.com/design/TfEFb9Z3XO0oJz2S87RMFE/?node-id=1-24638)。
对照 `_image` 检查圆角进度环与仪表盘，复核饼图、环形图及跑道图，无新增变形。
用户自己导入的 `1:22908` 页面与三基准页、此前 MG / ZIP 验证页均保留。

仍有 **205 个文本字体缺失提示**及指针/提示框阴影渲染差异；不宣称像素完全一致。
当前新 ZIP 已含所需数据，无需用户再次导出；发送端与接收端构建均通过，Node 测试
**115/115**。本轮未修改 MG 解码器，下节结构比较数字仍为此前实际运行结果。

## 2026-09-29 · 测试集 0929

输入：`测试集/测试集 0929/测试文件 0929-20260929-030505.mg` 与同名 ZIP。
Figma 文件 `TfEFb9Z3XO0oJz2S87RMFE`；保留原始 `_mg` / `_zip` / `_image` 三页。
最终真实插件导入页：[`只有这个页面有内容_mg_0929修复验证`](https://www.figma.com/design/TfEFb9Z3XO0oJz2S87RMFE/?node-id=1-18479)。

| 本轮实际结构指标 | 修改前 | 修改后 |
|---|---:|---:|
| Actual / Expected records | 1446 / 1691 | 2660 / 1691 |
| Missing | 934 | **0** |
| Extra | 689 | 969 |
| index / child-order | 2 / 1 | **0 / 0** |
| geometry / transform | 301 / 289 | 361 / 322 |
| font | 1 | 65 |
| paint / effect / text | 0 / 0 / 0 | 0 / 0 / 0 |
| deep-prop | 5147 | 10464 |

969 条 Extra 全部逐祖先追溯到 `libraryMaster` 依赖树，无画布多余根。
最终画布 12 个根、1691 个图层，所有根的坐标及逻辑尺寸与源 ZIP 一致；原导入只有 3 个根。
恢复 934 条原本不可比的记录后，deep 总数增加，**比较器仍非零退出，不称全部通过**。
主要残差按全量分桶：

- 四个 min/max 字段各 1691：旧 ZIP 的 0 表示未设置，MG 省略；接收端统一为 Figma null。
- layoutWrap / counterAxisSpacing 各 810：原生省略字段与旧 ZIP 的显式默认值不同。
- width 343、height 175、x/transform.x 各 301、y/transform.y 各 21：大量实例模板尺寸与自动布局求值差异；根及本次可见目标由实际导入核验，不以 raw 模板值冒充最终布局。
- fontWeight 212、fontName.style 65（含 DIN `Bold` / `-Bold`）、locked 153、exportSettings 81、spacing/padding 各 72；仍是结构残差，未全部归零。
- 新增 arcCornerRadius 16：原生圆角 4/9999，旧 ZIP 未暴露；PNG 与最终矢量渲染共同确认。

修复覆盖：已发布的本地组件集误当外部母版删除；多跳嵌套模板与覆盖路径；圆弧起止角度、
实例内半径覆盖、原生圆角端点；26 条省略高度的 1 px 仪表盘刻度；嵌套图标组件与遮罩；
min/max=0 导致的 1×1 布局；旋转 STRETCH / FILL 收尾；绝对定位右侧按钮组的 HUG 与右边界。
不兼容的嵌套遮罩/旋转布局保留可编辑 Frame，圆角弧线保留可编辑 Vector；不使用截图替代。

真实插件完成六轮导入，最终一轮成功 **1 页 / 1691 图层**。逐区对照原生图检查了全部 12 个根；
最终修复后截图复核图表按钮组、关闭图标、380×391.75 卡片、圆角进度环和仪表盘刻度。
最终构建对应上述页面。中间验证页已清理，基准页没有覆盖。

仍有实际限制：插件报告 **268 个文本字体仍缺失**，主要涉及 Microsoft YaHei / DIN；标题粗细与
文字宽度不能宣称完全一致。提示框及仪表盘指针的阴影在 Figma 出现不同的噪点/扩散效果，
MG/ZIP 的 effect 记录一致，此轮未实现跨引擎阴影等价。原生 PNG 某些根的像素边界与逻辑边界
有 0.25～2 px 差异，标题图片边界也不同；未以整个页面逐像素对齐作为通过标准。

回归（与本轮开始前保存的实际 JSON 作差，不引用历史计数）：

| Fixture | Missing / Extra | geometry / transform | paint / font | deep-prop | 本轮新增 |
|---|---|---|---|---|---|
| 0920 测试b端 | 0 / 1100 | 157 / 44 | 0 / 3 | 1591 → 1591 | 完整 JSON 相同 |
| 0806 插件测试 汇总 | 0 / 504 | 180 / 106 | 5 / 90 | 1268 → 1278 | 仅 10 条原生 arcCornerRadius；其他差集不变 |

Node 测试 **110/110**，两端 TypeScript/esbuild 构建成功，`git diff --check` 通过。
旧 0804/临时测试等 fixture 本机不存在；`.待处理 可忽视/NW- APP规范.mg` 按目录约定排除。
旧基准页不会自动更新；用户其他文件需用新插件重新导入。字体安装后可用插件「刷新字体」。

---

## 2026-09-19 续修：旧包自动布局换行

Figma 当前取证页：`20:5522`（mg）、`1:3943`（zip）、`1:6963`（image）。
首屏侧栏菜单横向溢出、筛选首行被挤出画板，mg/zip 同错；原始记录的孩子坐标仍保留完整多行。

根因：发送端未序列化 MasterGo `autoLayout.flexWrap/crossAxisSpacing`，接收端也未应用
Figma `layoutWrap/counterAxisSpacing`。原生 MG 输出同样尚无这两个字段，不能靠 props 比较发现共同缺口。

修复：新 zip 保留换行/行距（兼容直接属性与嵌套 AutoLayout）；接收端在逐页创建前，对未携带
显式 `layoutWrap` 的旧记录按完整孩子坐标恢复换行。只接受水平有序、至少两项后回到行首、
行间不重叠且行距一致的布局；忽略隐藏/绝对定位孩子，拒绝不完整、旋转、单列与普通横向溢出。
延迟布局阶段先应用换行/行距，再应用尺寸。未修改二进制解码规则。

| 本次指标 | 修复前 | 修复后 |
|---|---:|---:|
| 0920 mg 画布 WRAP 容器 | 0 | 29 |
| 0920 首屏可见筛选输入项 | 2 | 5 |
| 0920 mg/zip 旧包规则命中 | — | 29 / 29 |
| 0806 mg/zip 旧包规则命中 | — | 0 / 0 |
| 0920 deep-prop / missing | 1429 / 0 | 1429 / 0 |
| 0806 deep-prop / missing | 1280 / 0 | 1280 / 0 |

验证：两端构建成功，Node 测试 84/84；在现有 mg 页按同一恢复结果应用 29 个容器并截图核验
三个画板。未做完整插件重导入验证；zip/image 页保持原基准。此轮没有修改 decoder，结构比较
数字不变是预期。0806 本机实测记录 1631 / 1127、Extra 504，不沿用历史 Extra 242。

仍有残差：首屏表单标签实例的宽度/对齐覆盖（如 `标题label` 当前宽 80、zip 期望 113）导致
标签偏左；图像滤镜、mode 颜色和其他既有结构残差仍未修复。本轮不声称逐像素一致。
现有 mg 对比页已就地应用换行补丁；其他文档需要用新构建重导入，刷新字体不能修复布局。

## 2026-09-19 测试集「测试集 0920 / 测试b端」（当前主回归集）

```bash
node tools/compare_mg_import.js "测试集/测试集 0920/测试b端-20260919-182243.mg" \
  "测试集/测试集 0920/测试b端-20260919-182243.zip"
```

| 指标 | 修复前 | 修复后 |
|---|---|---|
| deep-prop | 15948 | **1429** |
| paint | 1355 | **4**（3 条图像滤镜字段映射 + 1 条 mode 颜色） |
| Extra | 1779 | **1100**（96 个外部库 master + 其 1004 条子树，预期） |
| index / child-order | 124 / 41 | **0 / 0** |
| text / font | 3 / 3 | **0** / 3（`PingFangSC` vs `PingFang SC` 拼写） |
| geometry / transform | 169 / 53 | 166 / 53（实例 FILL 宽度由 Figma 自解） |

规格见 `MG_DECODER.md`「2026-09-19」节，过程见 `MG_DECODER_JOURNAL.md` 同日。
渲染验证：`列表` 画板 `首页` 文字最深像素 image=(29,33,41)=zip，修复前 mg=(57,60,67)；
`功能` tab 文字 image/zip=(41,204,204)，修复前 mg 无填充；日期框描边 image/zip=(224,224,224)，
修复前 mg=(251,251,251)。

剩余 1429 行 deep：`regions[].loops` 顺序 380（渲染等价）、实例 FILL 宽度/x/transform 234、
VECTOR 顶点 cornerRadius 194 + 节点级 -1 哨兵 153、SVG fallback 128、strokeWeight 26（仅 2 条有
可见描边）、实例名 23、其余零散。

**需要重导入**：本轮全部是解码器/importer 变更，现有 `_mg` 页无法就地刷新。

首次重导入在页面收尾阶段超时（285 s，节点已全部建好、库 master 未清理）。根因是导入端
性能：实例子层 override 现在能对齐 633 个实例，`applyInstanceTextFormatting` 对每个文字都
重试加载缺失字体，而 `loadFontCached` 在失败时删除缓存条目——752 个实例文字 × 多个缺失的
PingFang 字面 = 数百次全字库 miss。修复：失败结果在会话内缓存（会话开始与「刷新字体」时清空）。

0806 汇总集同步受益：deep 1323 → 1280、paint 7 → 5、0 新增行，Extra id 集合不变。
`测试集/临时测试` 对在本机已不存在，本轮未跑。


## 2026-08-26 测试集「临时测试」（当前主回归集）

```bash
node tools/compare_mg_import.js "测试集/临时测试/临时测试.mg" \
  "测试集/临时测试/mastergo2figma-partial-pages-2026-08-26T08-20-53-958Z.zip"
```

| 指标 | 修复前 | 修复后 |
|---|---|---|
| deep-prop | 1304 | **60**（全部为已接受残差） |
| font | 166 | **4**（Source Han Sans CN vs Source Han Sans 命名） |
| geometry / transform / index | 15 / 6 / 2 | **0 / 0 / 0** |

剩余 60 行 deep：缺失字体文本的 fontWeight 0（API quirk，我们的值更真）、导出器专属 SVG
通道（svgMarkup/svgFallback ×1 矩形）、单行文本 '2' 的 paragraphSpacing。
Extra 124 = 外部库 master（预期，importer 收尾删除）。
0806 主回归集同步受益：deep 1396 → 1323、0 新增行。

Importer 侧两处修复对 **zip 和 mg 两条路径同样生效**：
1. `promoteSingleBooleanChild` 现在把外层 boolean 记录的填充搬给被提升的子 boolean
   （状态栏 信号/WiFi 图标此前整组透明——子树完整，只是 boolean fills=[]）。
2. `paintFilledMaskTwins` 跳过默认占位灰 #D8D8D8 的蒙版（标签行此前多一条灰底）。

第二轮回归修复：`libraryMaster` 只对**页面根**生效（画布内的库同步组件 组 16567 /
组 16709 曾被误删——比较器对 importer 的删除全盲，这类改动必须重导入验证画布）。

规格见 `MG_DECODER.md`「临时测试 fixture pass (2026-08-26)」，过程见
`MG_DECODER_JOURNAL.md` 同日期章节。


## 2026-08-06 可同步测试集「插件测试 汇总」（当前主回归集）

用户更新了测试集与同批基准 zip。新文件带来一个此前没有的场景：**整个 `首页普通版` 画板从
750 宽缩到 404**（404/750 = 0.538667），把 tag 26 的旧解读打穿。

| 集 | MG 文件 | 记录数 | 导出形态 | 状态 |
|---|---|---|---|---|
| `可同步测试集` | `插件测试 汇总.mg` | 1369（= 基准 1127 + 242 条外部库 master） | 编辑器全量导出 + 内嵌外部库组件集 | **missing 255 → 0**、index/child-order → 0、effect **40 → 0**；deep-prop 6067 → 1440（记录集补齐后 255 条新记录带进约 900 行既有可接受族） |

**记录集已完全对齐**：`Actual 1369 − Extra 242（外部库 master，预期）= 1127 = Expected`。
`Missing` 归零意味着不再有整棵子树丢失——这是本轮最重要的一项，见下面第 6 条。

```bash
node tools/compare_mg_import.js "可同步测试集/插件测试 汇总.mg" \
  "可同步测试集/mastergo2figma-partial-pages-2026-08-06T10-27-59-527Z.zip"
```

本轮五处修复（规格见 `MG_DECODER.md`，破解过程见 `MG_DECODER_JOURNAL.md` 2026-08-06 三节）：

1. **trailer tag 26 是"环境缩放"不是"实例缩放"**（6067 → 930）。它出现在普通节点上，只说明
   "这条记录所在坐标系被缩过 S 倍"；节点自己写的标量已是终值，乘它等于自伤。`mgNativeProps`
   等 10 处的 `effScale || trailer.scaleFactor || 1` 兜底删掉，只认 `effScale`。此前整棵树的
   vectorNetwork、默认 strokeWeight、模糊半径都被额外乘了 0.539。
2. **合成实例子节点的 trailer 是模板的**（930 → 639）。整份键拷贝把模板的 tag 26（组件内部
   环境，`核心功能 2` 存 1.111）也带了过来。只有真实 override 记录的 tag 26 描述副本自己。
3. **`mgFillContainerMeta` 现在给借来的字段盖戳**（639 → 576）。`mgInheritFromTemplate` 是就地
   填充的，到 `mgNativeProps` 时"自己的 corners"和"抄来的 corners"已不可分辨，而两者缩放规则相反。
4. **旋转读矩阵第一列**：`atan2(-m10, m00)`（transform 69 → 33）。第一行读法只对纯旋转成立，
   MasterGo 会存纯错切。
5. **两处"未知 tag 吞掉整条记录"**：特效的 `11 01`（40 个模糊消失，effect 40 → 0）、
   paint 的 `0d` 其实是图像调整子对象（三张调过色的照片完全没有填充）。

6. **38 条幽灵记录占住了 255 个真实节点的坑位**（missing 255 → 0）。节点扫描器的
   `\x03([^\x00]+)\x00` 把另一张 **id 关联表**（其 `03` 是单字节枚举，后面没有 `00`）的
   `…:6:1` 尾串当成了排序码，凭空造出 38 条无 type 的记录，而每条的 id 恰好是某个实例子节点
   的克隆 id；展开时复用了幽灵，发射时 `subtreeOf` 的 `!type` 闸门把它和整棵子树一起丢弃。
   排序码收紧为 `[\x20-\x7e]+`（可打印 ASCII，`a!`/`a ` 仍通过）。**画布表现**：
   `容器 359`（找桩充电地图）、`容器 537145`、`特色服务`、`容器 537143` 四整块此前是空的，
   框架 hug 到了残缺内容的高度（223.92 → 60.17 等）。

### 第三轮：视觉对照（MasterGo PNG vs Figma 渲染）

用户把 `首页普通版` 直接从 MasterGo 导成 PNG 放进 `0806 图片` Page（节点 `77:1581`），
和导入结果（`77:789`）逐像素对。**zip 是「API 说的值」，PNG 是「屏幕上画出来的样子」**——
后者能抓到比较器结构性看不见的一整类问题（两个包完全一致、但导进 Figma 就是不对）。

比较器：Geometry 198 → **182**、Transform 109 → **108**、Paint 8 → **7**、
deep-prop 1440 → **1396**；missing / type / parent / index / child-order / effect / text 保持 0。

| # | 现象 | 根因 | 层 |
|---|---|---|---|
| 1 | 快/慢 芯片渲染成正圆、里面的字大一倍被裁 | `record.instanceScale` 取 `n.trailer.scaleFactor`，而**嵌套实例是合成的、没有自己的 trailer** → 7 个嵌套实例从未 `rescale()`，锁定的组件子节点保持 22px 字号 / 7px 圆角 | 解码器 |
| 2 | 地图定位大头针是黑的（应为蓝） | 实例 override 的 key 是**扁平**的 `<实例>/<节点>`；逐层拼 `tplPath` 在中间层没有 override 时断链，`24:1747/24:0946` 的蓝色重着色失联 | 解码器 |
| 3 | 消息通知文字冲出卡片、`10` 角标被顶出行外 | `1c 08` 的 `03 03` = **TRUNCATE**（此前当成 WIDTH_AND_HEIGHT）；且 Figma 已废弃并**拒绝** `TRUNCATE`，赋值抛异常被吞 → **zip 路径同样中招** | 解码器 + importer |
| 4 | 附近充电按钮的纸飞机图标消失 | raw 记录的显式尺寸被自己的 tag 26 又乘一遍（24 → 1.55），保险丝 `n.w == tpl.w * s` 因 `templateRef` 尚未填充而从未生效；命中的 32 条**全部**错 | 解码器 |
| 5 | 地图纹理跑到标签栏底下 | 原生 Group 的 finalize 只保留 `layoutAlign/Grow/Positioning`，坐标交给 `figma.group()` 算；延迟布局先给父级写 `layoutMode`（group 被吸进流式槽位）、后翻 ABSOLUTE，此时已无坐标可还原 → **zip 路径同样中招** | importer |

**剩余 1396 条 deep 残差的分布**（均为已归类的可接受差异或已知缺口；补齐 255 条记录后
既有族按比例放大。第三轮又消掉约 44 行几何/paint）：

- **585 条几何**（x/y/width/height/relativeTransform）：多数是实例子级——Figma 端是真
  InstanceNode，几何由 Figma 的 auto-layout 自己解，比较器可见、画布不可见；其余是文字盒的
  亚像素差（基准的盒子来自实时字体排版，取整成 8/17/27，我们按模板 × 缩放算）。
- **479 条字体**：大部分是基准侧 artifact——实例内未被覆盖的文字，MasterGo API 返回 Figma
  默认样式（12 / Source Han Sans / Regular / PERCENT / AUTO），我们给的是真实模板值；
  少量是显示名拼写（`AlibabaPuHuiTi` vs `Alibaba PuHuiTi`、`Bold` vs `粗体`）——
  **显示名不在 `.mg` 里**，只存 PostScript 名，无法推导。导入端 `fontLoader` 的归一化匹配
  已经把空格/连字符抹平，所以 family 一侧不影响加载。
- **248 条 = 62 个节点 × 4 个 SVG-fallback 字段**（`svgMarkup` / `svgFallback` /
  `receiveCreateOverride` / `vectorFallback`）。zip 导出器判定这些矢量的 region 无法回放，
  改发 SVG；`.mg` 侧没有这个信息，我们发真 vectorNetwork。**唯一可能真的更差的一块**——
  若某个矢量确实靠 region fallback 才对，我们会渲染错，需要在 Figma 里逐个核对。
- **53 条 VECTOR 节点级 cornerRadius**（顶点半径逐条正确，渲染不受影响）。
- **34 条 `layoutAlign = STRETCH`**：来源字节未定位，见
  `MG_DECODER_UNKNOWN_FIELDS.md`（trailer / 显式尺寸 / layoutGrow / 父 layoutMode 四维交叉表
  均无分离度）。
- 13 条 paint `blendMode` PASS_THROUGH vs NORMAL（Figma 对 paint 两者同义）、28 条零散。

## 2026-08-05 可同步测试集（上一代基准对）

| 集 | MG 文件 | 记录数 | 导出形态 | 状态 |
|---|---|---|---|---|
| `可同步测试集` | `插件测试 汇总.mg` | 681（2 页：覆盖集 344 + 真实页 0806） | 编辑器全量导出 + 内嵌外部库组件集 | deep-prop **430 → 76**（0806 页 415 → 62，覆盖页 15 → 14 既有）；type/parent/index/child-order/effect/text/vectorNetwork 全 0；paint 60 → 1；font 14 → 1 |

```bash
node tools/compare_mg_import.js "可同步测试集/插件测试 汇总.mg" \
  "可同步测试集/mastergo2figma-partial-pages-2026-08-06T02-34-51-120Z.zip"
```

本轮修的字段族（规格见 `MG_DECODER.md`「Library-master copies & instance-child inheritance」）：
paint 的 `08` alpha 被默认 1 的 `09` 覆盖（51 个半透明填充/描边被压成不透明）、tag 17
"无 effects ⇒ 圆角 10" 的历史 hack（29 个直角节点被凭空加圆角）、blendMode `0xff`=NORMAL、
sort code 非字母数字导致注册表记录整条丢失、字体族取 PostScript 名而非显示名、外部库 master
识别（容器 `07 03`）、slash-id 即模板链、容器 meta 逐字段继承、trailer `20`=layoutGrow。

**第二轮（按用户在 Figma 上看到的实际差异）**：VECTOR 的 geometry hash 可以躲在 `04 <float>`
后面（`1c 01 04 <f> 07 <hash>`）——不跳过就整条 vectorNetwork 丢失，画布上是一个**看不见的图层**
（tab bar 的 `logo`，也就是首页那一格空白）；font run 的空字体串拼写 `06 00` 未消费，导致多 run
解析整体回退到 legacy 单串路径——状态栏 `9:4` + `1` 两个 run 只剩 `1`（时间显示成 "1"）；
实例子级的 auto-layout gap/padding 是**覆盖值**不是组件值（tab bar 存 20/24 vs 组件 38/40），
`applyInstanceChildOverrides` 现在逐项回放。

**第三轮（组 370 的 auto-layout）**：标量 `19` override mask 在带库导出里是**九字节 LEB128**，
`mgReadVarint` 的 35 位守卫返回 NaN → 标量 walk 在那里断掉 → 后面的 `1a` templateRef、
`1b` owner 全部静默丢失（大文件夹具因此少了 6 条记录的页可达性）；实例壳对组件 meta 是
**逐字段合并**不是整体采用（整体采用会把实例自己的显式零 padding 吃掉，变回默认 10），
且要记住哪边来的——自己的值是终值，借来的才乘实例缩放（否则缩放实例的 padding 会被乘两次）；
存根的 trailer 若 `21`/`22` 都不提，就是"没覆盖 sizing"，用组件的标记（tab bar 那一行
因此从 hug 变回 FIXED 750）。

**填充型蒙版（导入端语义差，非解码差）**：MasterGo 会**画出**蒙版图层自身的填充，Figma 的
蒙版只提供 alpha —— tab bar 那个渐变圆 `圆形 865` 在 mg 和 zip 两个包里都是 `isMask: true`，
所以两边导入都看不到它。`paintFilledMaskTwins` 在会话收尾时给每个"有可见填充的蒙版"在**它下方**
插一个非蒙版副本：蒙版继续裁剪上方兄弟，副本负责上色。跑在所有实例创建并按位匹配完覆盖之后，
所以给 COMPONENT 加的副本会自动传播进实例。本集统计：每次导入 2 个填充型蒙版。

**剩余 76 条 deep 残差的分布**：14 条属旧覆盖页的既有族（与本轮无关，改动前后逐条相同）；
约 36 条是 `24:696/*` 实例子级的 x/width —— MasterGo 侧 auto-layout 重排后的物化值，
Figma 端该实例是**真 InstanceNode**（`mainComponentId` 重链），子级几何由 Figma 自己解，
比较器可见但画布不可见（gap/padding 覆盖回放后结果一致）；12 条是 zip 导出器独有的 SVG
fallback 字段（`svgMarkup` / `vectorFallback`，`.mg` 侧无来源）；9 条是 `↳ Time` 的
SFProText 字体名拼写（zip 报 `SFProText-Semibold`/Regular，我们报 `SFProText`/Semibold ——
按 zip 拼会把 `Roboto-Regular` 也整成 family，且两种拼法在 Figma 里都是缺失字体，视觉无差）；
4 条 VECTOR/POLYGON 节点级 cornerRadius（顶点半径已正确，渲染不受影响）；
2 条亚像素 y。

**外部库 master**：`标签栏` COMPONENT_SET（235 条记录）在 `Extra records` 里是**预期的** ——
它必须被还原，实例才能 `createInstance()` 重链；导入端在 `completeImportSession` 收尾时
调用 `removeLibraryMasterNodes()` 删除，Figma 画布上看不到它（Figma 会保留已删除主组件的实例）。

## 2026-08-05 大文件设计系统（新增基准）

| 集 | MG 文件 | 记录数 | 导出形态 | 状态 |
|---|---|---|---|---|
| `测试集/大文件` | `测试集 0804.mg` | 205,005 层/69 页 | **库文档自身的编辑器全量导出**（34.6MB，200,903 条原生记录，冒号 token 页面表，含 12 个外来离画布 master） | 69 页逐页「发射 ≥ 可达」零缺口；按钮页 1818/1818（button/button-group COMPONENT_SET 完整） |

该集没有 zip 基准（只提供了 .mg），验证方式为解码侧自证：逐页对比
「页可达节点数」（parent 链上溯到页 id 的 typed 记录数）与实际发射数，再抽查关键组件树。
share 判定规则见 `docs/MG_DECODER.md`「Share-mode discriminator」（sort-code 信号）与
JOURNAL 2026-08-05（下）条。**特斯拉夹具已由用户删除退役**，回归矩阵改为本表三组。

## 2026-08-05 带外部库测试集（基准对）

| 集 | MG 文件 | 记录数 | 导出形态 | 状态 |
|---|---|---|---|---|
| `测试集/带外部库测试` | `测试集 0804_1_32.mg` | 997/997 | **编辑器导出 + 内嵌外部库**（28MB，195k 条原生记录，冒号 token 方言） | 对照组逐字段 **0 diff**（0.015 容差） |

基准不是 SendToFigma zip，而是 `测试集 0804_1_32 手动复制对照组.mg`（同内容手动复制进
干净文件，MasterGo 物化显示名/值）——两文件 id 空间不同，用位置配对树比较
（根按 x,y 排序、子级按 type|name|round(x,y) 键配对，根级差全局画布偏移）。可接受残差：
9 条源文件本身的 0.5px 坐标差（复制取整）、18 条 orig 比对照组多解析出的中英混排
styledTextSegments（更优）、1 条被 segments 覆盖的节点级 fontName。修复明细见
`docs/MG_DECODER.md`「Library-bearing editor export form」与 JOURNAL 2026-08-05 条。
回归：0712 转换字节一致；特斯拉仅 2 条 "20º" live-font 残差闭合（Inter/22 猜测值 →
Montserrat Light/50 真值）；`node --test` 23 过 2 挂与 HEAD 相同（存量失败）。

## 当前基准（四个测试集）

| 集 | MG 文件 | 记录数 | 导出形态 | 状态 |
|---|---|---|---|---|
| `测试集/0` | `插件测试.mg` | 191/191 | share（194 component-root 标记） | **全类别 0** |
| `测试集/1` | `测试集 0710-1.mg` | —/— | share（62 标记） | 45 geometry / 32 transform / 157 deep（既有运行时派生族） |
| `测试集/2` | `测试集 0710-2.mg` | 1357/1357 | **完整导出**（0 标记，无 share 模式） | 7 geometry / **9 deep**（同一运行时派生族，见下） |
| `测试集/0711-1` | `测试集 0711-1.mg` | 23/23 | share | 除 `0:50 Subtract` 宽高（1 geometry / 2 deep，布尔结果盒族）外全 0 |

比较命令（每集）：

```bash
node tools/compare_mg_import.js 测试集/<i>/<file>.mg 测试集/<i>/<baseline>.zip --json
```

任何解码改动必须四集全跑：目标集改善、其余集 diff **逐条 byte-identical**（不只是计数相同）。
本轮实测方法：worktree 取 HEAD 双跑 `--json`，按 JSON 行做集合差 —— added 必须为 0，
removed 必须全部属于本轮目标字段。

## 本轮（2026-07-11 letterSpacing + 渐变视觉真值 pass）修复

1. **letterSpacing 破解**（样式条目 `08`/`0b`，另 `06` = 行高单位旗标）：
   `08 <f>` = 字距值（负值=压缩字距）、`0b 01` = 单位 PIXELS（缺省=PERCENT）。
   测试集/1 与 /2 各消掉 142 条 unit-only 残差（上一轮"字节级无区分位"的结论被
   `0b` 推翻）；0711-1 的 4px 字距样本逐值命中。
2. **渐变 ratio 视觉真值翻案**：ZIP 基准对该字段**不是 ground truth** ——
   MasterGo 插件 API 的 transform 用折叠值 `min(r, 2|major|/r)` 构建，与自家渲染器在
   `r² > 2|major|` 时不一致且不可逆（Tesla 车身截图实锤，见 `MG_DECODER.md`）。
   - 裸 `03`：scalar 直存 ratio（不再 min()）。
   - 扩展 `06` 子对象：`{scalar, field06/scalar}` 分支对取**较大者**（同一设计两次
     导出存相反分支：0710-2 存 0.4117 除法得真值、0711-1 直存 3.5696）。
   - 比较器新增 `foldGradientTransform` 归一化：已知导出端折叠不再误报 decoder 回归。
   - SendToFigma：优先信运行时可能提供的真实第 3 个 handle（typings 只声明 2 个）。
   - **zip 侧径向渐变已修（当日晚，SVG 自证）**：导出端对含径向渐变的节点做
     `exportAsync(SVG)`，从渲染器输出的 `<radialGradient gradientTransform>` 反推真
     ratio（`enrichRadialGradientTruth` + `serializers/svgGradientTruth.ts`），绕开 API
     折叠；**需重新导出 zip 生效**。ratio 对 viewBox 平移/统一缩放不变；按 stops 匹配
     paint；门槛子树 ≤40 节点、SVG ≤2MB，失败静默回退。角向/菱形无 SVG 等价物，
     仍为折叠近似。测试 `svgGradientTruth.test.js` 4 项（合成 Tesla 用例 + 跨插件
     transform 一致性断言）。**第一次重导出实测翻车**：MasterGo 的 SVG 导出器把
     半径写反槽位（沿轴/垂直互换），产出第三个错误值 0.2006；已改为双候选读取 +
     「沿轴半径==|p1−p0|」不变量仲裁（两节点实测命中真值），需**再次重导出** zip。
3. **SECTION 恒 FIXED/FIXED**（trailer 21/22 对 SECTION 无意义）。

## 2026-07-11 大文件修复（特斯拉 Model 3 车载系统）

- 无斜杠 Boolean 槽位覆盖记录（VECTOR 仍带子）改判 BOOLEAN_OPERATION 走布尔树，
  修复 5779/5643 还原计数崩溃；四回归集零触发。
- `mgFindTemplateRoot` 名字门槛前置，转换从二次方降为线性（大文件分钟级→秒级）。

## 剩余项（有意不修，运行时派生族）

- 测试集/2 的 9 deep + 7 geometry 与 0711-1 的 Subtract 宽高同族：2 Group / 2 Subtract
  （布尔结果盒需路径求值，.mg 存 MasterGo 自身包围盒）、3 connector waypoints ±1px、
  文本派生尺寸。Figma 导入时 figma.subtract / 实时字体会自行重算。
- 测试集/1 的 45/32/157：文档已记录的 live-font / Boolean 运行时派生族。

## 历史

- 2026-07-10 测试集 2 全量导出 pass：几何 blob 零压缩浮点、MD5("") 空 blob、
  扩展渐变 `06` 解析（除法规则本轮已被 max() 取代）、absent-`0a` padding 缺省。
- 2026-07-10 文本/渐变 pass（插件测试.mg 全类别归零）：样式表 `0c/12`、decoration、
  lineHeight `-1=AUTO`、font-run 列表、渐变裸 `03` ratio min() 规则（本轮已改直存）、
  零宽细线、按钮实例居中平移。
- 更早（1388 记录旧 fixture,文件已删）：顺序标量解析、`_mg` 页名后缀、Boolean 叶裁剪、
  实例可见性/浅 transform、radial axis-scale、GROUP 重算、quarter-stroke Boolean、
  v2 包校验和回滚。

## 验证

- `node --test tools/tests/*.test.js`：25 项通过。
- `ReceiveFromMasterGo` / `SendToFigma` `npm run build`：均通过（`ui.html` 由构建生成）。
- 四集 comparator：集 0 全零；集 1/2 严格差集 added=0、removed 全为 letterSpacing；
  0711-1 仅剩 Subtract 族。

## 比较器盲区（务必知道）

`tools/compare_mg_import.js` 调 `convertMgPackageToV2Entries(entries, name)` **不传 options**，
而插件 UI 传 `{ slimInstanceDescendants: true }`。所以比较器测的是**不瘦身**的包，
`mgSlimInstanceDescendantProps` 的白名单回归它一条都看不见 —— 2026-08-05 就是这样让实例子级的
auto-layout 覆盖静默失效了三轮。白名单必须覆盖 `applyInstanceChildOverrides` 读的每个字段
（visible / opacity / characters / fills / strokes / itemSpacing / padding*），
由 `tools/tests/mgPackage.test.js` 的单测把关。

### 2026-08-26 第四轮补充：蒙版补漆改为按 trailer `1e` 位门控

- `.mg` trailer `1e 01` = 蒙版自身渲染填充；无此位的蒙版是"仅形状"，importer 不再补漆孪生。
- 临时测试橙色 banner 卡（矩形 148535）修复后与 MasterGo 参考图逐点最大通道差 1/255。
- 比较器数字全部不变（record 级字段不可见）：临时测试 0/124/0/0/0/4/60，0806 同前。
- zip 导入无此字段、维持全量补漆：临时测试橙卡在 zip 页仍过饱和（导出链无法拿到该位，mg 反超 zip）。

### 2026-09-06 · 测试 0906 外部组件

输入：`可同步测试集/测试0906/测试 0906.mg` 与同目录 09-25-56 导出 zip。

| 检查 | 修复前 | 修复后 |
|---|---:|---:|
| Missing | 0 | 0 |
| Extra（临时母版树记录） | 0 | 2148 |
| Geometry | 61 | 59 |
| Transform | 52 | 50 |
| Font | 9 | 9 |
| Deep props | 311 | 302 |

Type / Parent / Index / Child order / Effect / Text / Vector / Paint 均为 0。
增加的 2148 条属于 62 棵被引用的外部母版树，导入后清理，原画布仍为 1413 层。
恢复 mainComponentId 使 nav row 成为 INSTANCE，并由母版恢复方向盘 Boolean；
这两项不能用 deep props 数字衡量。保留的 302 条包含既有几何/transform、字体及
其他 props 差异，本轮未宣称全样本像素一致。

其他可用样本「插件测试 汇总.mg」对 detached HEAD 生成包 A/B：Missing 0、
Extra 461（母版依赖）、所有 mismatch 类别 0。历史双 fixture 的原始 zip 当前不在
本地，未将此次 A/B 冒充历史基准复测。两端 build 通过；测试 28/30 通过，
2 项既有失败已在 HEAD 复现（shallow visibility mask、container meta absent padding）。

真实 Figma 导入验证（最终生成的 ui.html）：6 个 nav row 均为 INSTANCE，预期的
右转/左转/四路转向/目的地图标可见；方向盘 Union 为 36.9873 × 36.9873，
剩余临时组件数 0。修复页「临时测试用_mg_修复0906」保留用于检查。

### 2026-09-06 · 杂记 副本

本地无对应 zip 基准，以本轮前后解码 A/B、MasterGo UI 和实际 Figma 重导入验证。

| 项目 | 修复前 → 后 |
|---|---|
| 页数 / 记录数 | 6 / 1161 → 6 / 1161 |
| 恢复的空 fills | 769（680文字、86容器、3矩形） |
| 原来非空的 fills / strokes 发生改变 | 0 / 0 |
| 已定位 HEIC 灰色占位 | 1 → 0 |
| 杭州页空 fills 文字 | 22 → 0 |

HEIC 经插件 UI 本地转 PNG，最终图片3072×3072。138个文本仍报字体缺失，
属于环境字体限制；本轮不声称全画布像素一致。旧汇总样本1830记录与修改前
完全一致；测试33/35通过（2既有失败），双端构建通过。

### 2026-09-06 · 杂记跨页实例

更新样本13页4387记录，三个交通卡实例（542:0377 / 542:0775 / 542:0531）
的mainComponentId均正确，但母版378:1687位于后续页面。修复仅在importer，
解码记录和所有props保持不变，比较器无法衡量本项。重链队列跨页保留，
只持有实例覆盖子树。36测试34通过、2既有失败；双端构建通过。
实际验证：按原顺序导入横店/通勤两页（781层），交通卡 Frame 3 → 0、
Instance 0 → 3，源记录数量未变。新增验证页标记“（跨页实例修复）”。

### 2026-09-06 · 春节页文字样式

| 项目 | 修复前 → 后 |
|---|---|
| 整份杂记记录 | 4387 → 4387 |
| 春节页文本Inter回退 | 53 → 0 |
| 本页命名样式绑定 | 0 → 23整段 + 21范围文本 |
| 标题 | Inter 14px → 本地“大标题”64/77 |

另9个文本为匿名字体覆盖，正确恢复PingFang Semibold，未冒充命名样式。
实际页面导入108层，无缺失字体提示；混合正文保持不同字重。
本地没有杂记zip基准，采用源稿UI与真实重导入验证，不声称整页像素差归零。
旧汇总1830记录逐条A/B不变；42测试40通过、2既有失败，双端构建通过。


## 2026-09-06 · 自由抽屉半透明白色覆盖层

`552:1892`（矩形 13）的填充引用 `552:1933` → paint `552:1934`，
字段 08 的 ARGB 为 `(0.5, 1, 1, 1)`，同时显式写入 09=1。MasterGo
属性面板显示 FFFFFF / 50%；原导入得到 opacity=1，遮住下方 12 个色块。
SOLID 的 09=1 不应覆盖 08 alpha；09 非默认值仍沿用现有优先级。两者不能
相乘：旧汇总 fixture 有 10 个填充/描边将同一透明度写在两处，相乘会重复衰减。
本次仅修改解码器，importer 无改动。

A/B 对本轮开始时的解码器（包含先前未提交修复）：汇总 1830 条记录完全相同；
杂记 4387 条记录及结构不变，2217 个节点共 2234 个属性差异均为 paint opacity。
自由抽屉 39 条记录仅矩形 13 的 fill opacity 从 1 变为 0.5。当前目录没有
配对 zip，未声称运行 zip parity。测试 43 项，41 通过，2 项为已有失败。

实际插件重导入自由抽屉成功，画布 38 节点（与原导入页一致）；新页
`5:22129`「自由抽屉（透明度修复）」、容器 `5:22130`、覆盖层 `5:22143`。
Figma API 确认白色填充 opacity=0.5；渲染截图中 12 个色块重新可见。
原页保留。两端构建通过；该解码修复需重导入，刷新字体不会应用它。


## 2026-09-08 · 测试文件 09008 外部组件范围

输入：`测试集/测试文件 09008/测试文件 09008.mg` 与同目录
`mastergo2figma-partial-pages-2026-09-08T07-20-03-412Z.zip`。

| 检查 | 修复前 | 修复后 |
|---|---:|---:|
| 解码记录 | 23647 | 777 |
| ZIP 基准画布记录 | 756 | 756 |
| Missing | 0 | 0 |
| Extra（临时母版树记录） | 22891 | 21 |
| Font / Paint / Deep props | 40 / 17 / 518 | 40 / 17 / 518 |
| 真实 Figma 页根数 | 45 | 6 |
| 真实 Figma 残留 Component / ComponentSet | 5126 / 24 | 0 / 0 |

其他具名 mismatch（type/parent/index/childOrder/geometry/transform/effect/text/vector）
均为 0。756 条画布 props 和 mainComponentId 逐条不变；所有非 Extra 差异集合
added=0、removed=0。新增包含五棵 / 21 条实际需要的母版依赖，完整/精简路径均
777 条，mainComponentId 无悬空。修复仅在 decoder 的可达性与依赖收集，importer
未改；生成的 ui.html 已更新。

实测新构建插件成功完成，UI 报告 1 页 / 756 图层。交付页
`5:12`「页面 1_mg_修复09008」有六个 375×812 框架、23 个真实 INSTANCE、
0 COMPONENT、0 COMPONENT_SET。旧「页面 1_mg」39 个残留母版根也已清理，
保留六个原框架。原页面不作为新构建导入证明。

保留残差：插件报告 3 个图片缺失、57 个文本字体缺失；518 条 props 残差包含
字体/行高/字距、padding 和 paint 等既有字段，未经本次逐项修复，不声称全画布
像素一致。旧版崩溃没有异常日志；已确认无关组件过量，新版真实导入无崩溃，
但不将“原崩溃必定是 OOM”写成已证实事实。

另一个现有主样本「插件测试 汇总.mg」与现有配对 zip：1830→1631，
Missing=0，Extra=703→504，182 geometry / 108 transform / 90 font / 7 paint /
1323 deep 均逐条不变。detached HEAD 完整/精简 A/B 均只去掉199条临时母版
记录，画布 props 不变。其他历史 fixture 本地已不在；“待处理 可忽视”不纳入
本次处理。两端 build 通过；49 测试47通过、2既有失败（修改前48测试46通过）。

应用方式：后续导入重新打开本地插件即可使用新包；已有文档需重导入才能应用
依赖裁剪，刷新字体不能执行组件清理。本测试文件已完成真实重导入及旧页残留清理。


六屏 image / zip / 新MG截图已逐屏检查。登录页背景图在zip和mg均缺失；MG
消息中心标题区仍有纵向位置差，文字/勾选项存在字体或布局差异，保留待独立定位。
前三屏九个背景取样最大通道差≤1，但这不代表整屏像素一致。

## 2026-09-08 · 09008 image / ZIP 画面修复（第二轮）

逐屏对照 `页面 1_image` 与 `页面 1_zip`，定位到以下共享导入问题：

- 三个登录/重置页的蓝色球面背景变灰：ZIP 的 `image_003.bin` 实为
  RIFF/WEBP，3840×1440，30026 字节。接收 UI 按文件头识别并在本地 Canvas
  转 PNG，旧 `.bin` 也兼容；失败仍发送原字节，由原缺图路径计数，不中断下一图。
  发送端 RIFF 第四字节误写成 `0x47`，同步更正为 `0x46`。
- `苹方-简 / 常规体` 等中文名称被原字体归一化逻辑删空，已按本机
  Apple PingFang.ttc 的 English / zh-CN name 表建立地区与字重别名。
  保留未知中文名称，避免错误匹配；完整 face name 同时出现在 family/style
  的情况按实际已安装 family + style 匹配，不把缺失 Bold 替换成 Semibold。
- 三处欢迎语源高度 80、固定行高 40，Figma 混合字号文本实际高度 87，
  第二行下移 7 px；本机属性面板也确认 87，并以 Inter 复现相同宿主行为。
  对明确换行、每行单字号且字号不同、样式范围完整、源高度恰等于行高之和的
  WIDTH_AND_HEIGHT 文本，恢复为透明 Frame + 逐行可编辑 Text。
  保留外框 144×80 与每行 40 px；有自动折行、空行、段落间距、mask、
  不同显式行高、范围不完整或单行内混合字号时继续普通 Text 路径。
  这是渲染兼容转换，不改源字符或 decoder，代价是这些段落分行编辑。

最终构建在本机插件完整导入 ZIP 成功：UI 报 1 页 / 756 个源图层、0 缺图、
38 个缺字体文本（仅剩 PingFang SC Bold 与 HarmonyOS Sans SC Regular；包含
隐藏内容）。中间版本曾报 41，补上 full-face-name 匹配后降为 38。
交付页 `5:2742`「页面 1_zip_修复09008」六个根框架均保留；实际后处理后
753 个后代节点（原 ZIP 后处理 747 + 三段欢迎语新增六个行节点）。三段欢迎语
外框高 80，行 y 为 0 / 40，均为可编辑 Text；三个背景均恢复。六屏截图逐屏
复核，登录屏按主框架裁切对齐，排除两端截图阴影边距 30 / 20 px 的差异。
旧 image / ZIP 页面保留作基准；本轮两个中间导入页与排版诊断页已移除。
上一轮 MG 修复页不作为本轮 ZIP 修复后的实测结果。

两端构建通过；54 测试中 52 通过、2 个原有失败仍为 visibility mask 默认值
与 container padding（见上一轮基线说明）。新增字体、WebP 与混合字号行分割
测试均通过。两个现有配对样本 compare 再跑：09008 Missing 0 / Extra 21 /
Deep 518；汇总 Missing 0 / Extra 504 / Deep 1323，与上一轮相同。
这些 props 比较无法覆盖本轮图像解码与文字分行效果，画布实测另行记录如上。
本机缺失字体仍可能产生字形细节差异，不声称像素完全一致。

## 2026-09-08 · 09008 原生 MG 修复闭环（第三轮）

本轮直接修改 `mgPackage.js`，补齐 UTF-8 中文字体条目、百分比行高 `07 01`
（节点／混合文字／样式输出共用单位函数），以及两个蓝色登录按钮的蒙版渲染
组合 `2f 01 36 01`。共用 importer 的 WebP 转换、字体别名和可编辑欢迎语分行
也在 MG 的实际 `slimInstanceDescendants:true` 路径验证。

| 检查 | 上一轮 MG | 本轮 MG |
|---|---:|---:|
| 解码记录（完整／精简） | 777 / 777 | 777 / 777 |
| Missing / Extra | 0 / 21 | 0 / 21 |
| Font mismatches | 40 | 20 |
| Deep props | 518 | 367 |
| 缺图（本机插件） | 3 | 0 |
| 需绘制自身填充的按钮蒙版 | 0 | 2 |

09008 移除 151 条 deep diff、20 条 font diff，added=0；两个 maskRendersFill
由 false→true，只有 `3:71805` / `3:71503`，其他蒙版不变。汇总样本完整 diff
集合不变（deep 1323 / font 90 / paint 7），全部 maskRendersFill 也不变。
新增字节级中文字体／行高／蒙版组合回归测试；57 项测试 55 通过、2 个既有失败。
两端 build 与 diff --check 通过。

最终本机插件导入 UI 报 1 页 / 756 源图层 / 0 缺图 / 31 个字体缺失文本。
交付页更新为 `5:5436`「页面 1_mg_修复09008」：六个 375×812 根框架、
23 INSTANCE、0 COMPONENT/COMPONENT_SET；欢迎语三段均高 80、两个行节点高
40；输入提示为 14 px、行高 22。旧修复页与本轮中间导入页已移除，原始
`页面 1_mg`、`页面 1_zip`、`页面 1_image` 和 ZIP 修复页仍保留。
六屏 image / ZIP / MG 截图复核，最后额外重导入验证两个按钮：底色采样
(40,550)、(80,570) 均与基准同为 RGB(47,127,252)。背景取样 (160,60)
仍有最大 2/255 的色差，未声称全图像素一致；尚余 367 条 props 残差与缺失字体。
依赖、字节解码、蒙版及文字分行修复需重导入；字体匹配可单独用“刷新字体”。
本测试文件已由代理完成真实 MG 重导入，无需用户再次操作。


## 2026-09-09 · 0909 毛玻璃图标

Fixture: `测试集/0909/测试文件 0909.mg` + `mastergo2figma-partial-pages-2026-09-09T02-59-48-819Z.zip`.

| Check | Before | After |
|---|---:|---:|
| Source records | 41 | 41 |
| Missing / extra | 0 / 0 | 0 / 0 |
| Effect differences | 4 | 0 |
| Deep prop differences | 4 | 0 |
| All other comparator categories | 0 | 0 |
| ZIP erroneous translucent mask twins | 4 | 0 |

Native effect scalar 16 is now consumed; ZIP fallback avoids painting black alpha
coverage masks under background blur. Current Figma pages `32:2` MG and `32:55` ZIP
were corrected in place; reference `32:121` remains unchanged. Four image/ZIP/MG
comparisons verified; small edge and blur raster differences remain (MG mean per-channel
0.36–1.58/255; max 31/255). Full/slim records identical. Existing page corrections need
no reimport; other existing imports require reimport for these code changes.

Available main regression 汇总: HEAD/current diff sets identical, deep 1323,
geometry 182, transform 108, font 90, paint 7, effect 0, missing 0, extra 504.
09008 fixture is no longer present, so its historical numbers were not re-run.
Both builds pass, 57/59 tests pass; the two baseline failures remain unchanged.


### 0909 follow-up: white-stroked alpha masks
User reimport page 37:361 exposed an incomplete importer guard: all four source
coverage masks have visible white strokes (~1.33px). Earlier inspected pages had
no strokes, so the no-stroke test falsely appeared sufficient. The fallback now
accepts white SOLID strokes as coverage; colored/black/gradient strokes remain
excluded, and explicit native flags still win. Added the actual white-stroke
case to the regression test. Corrected the four erroneous twins on page37:361
in place, retaining original mask strokes. Existing ZIP needs no re-export.
Both builds pass; 57/59 tests pass (same two existing failures). Native UI import
verification was attempted but blocked by CUA noWindowsAvailable on the file
button; do not claim a completed fresh plugin import for this follow-up.


## 2026-09-15 · 测试集 0915

Inputs: `测试集/测试集 0915/测试文件 0915.mg` and
`mastergo2figma-partial-pages-2026-09-16T03-02-35-487Z.zip`.
Figma file `9oDyRxEvLn5HdVWNX8QFAT`; original MG/ZIP/image pages retained.
Component images were intentionally not supplied; component QA uses ZIP only.

| Check | HEAD before | Fixed |
|---|---:|---:|
| Decoded records | 3525 | 495 |
| ZIP records | 466 | 466 |
| Missing / extra | 0 / 3059 | 0 / 29 |
| Type / parent differences | 0 / 0 | 0 / 0 |
| Root/sibling index differences | 2 | 0 |
| Geometry differences | 1 | 1 |
| Effect differences | 2 | 0 |
| Font differences | 92 | 92 |
| Paint differences | 226 | 21 |
| Deep prop differences | 4818 | 831 |

Decoder: inactive paint/effect fields, component metadata object, explicit sizing
bytes, control-point indices, sparse layout inheritance and raw text recolor runs.
Importer/UI: preserve and replay instance typography, and keep outer boolean paint
when promoting a child that already has a different visible fill.

Final build was imported through the local Figma plugin: 2 pages / 466 source layers,
121 missing-font text nodes. Final pages: `1:6102`「页面_mg_修复0915」 and
`1:6546`「组件_mg_修复0915」. Main page has exactly three frames,403 descendants,
no residual component sets; component page has15 roots/60 descendants and matches
ZIP names/types/sizes/child counts. Three temporary library masters and their29
records support linking and are removed by importer cleanup. Four intermediate
pages from two earlier imports were removed.

Final main frames: `1:6136` 名录库375×1012, `1:6318` 事项评价375×667,
`1:6442` 诚信管理375×888. Evaluation instance texts are14px/20px at y108/136/164,
not the master's11px/16px. Final ellipsis is white in 名录库 and#333333 in the two
light headers. The remaining serialized union height550 vs ZIP709 is recomputed
by Figma to709 on node `1:6482`, so the live boolean bounds match.

Three image/ZIP/MG screenshots and a ZIP/MG component comparison were inspected.
Eleven flat-color samples across page backgrounds/cards/gradient/button/tabs match
exactly (max channel delta0/255). Full-frame glyph/weight/antialiasing differences
remain; components have no MasterGo raster baseline. ZIP's existing 诚信管理 tab
SVG fallback is distorted while corrected MG native geometry matches the image;
this separate ZIP fallback discrepancy remains outside this native-MG fix.

Remaining831 deep-prop differences are explicitly retained, not declared full parity:

- 529 paint/effect blendMode NORMAL vs PASS_THROUGH encodings.
- 140 layout:78 sizing,24 constrainProportions,20 layoutAlign,15 inactive icon-frame
  spacing/padding,2 nested search layoutGrow,1 serialized boolean height. Current
  screenshots/live bounds show no corresponding major mislayout; resize semantics
  are not certified by a static render check.
- 92 font family Source Han Sans CN vs Source Han Sans;121 missing-font nodes in
  the actual plugin include dependencies/instances, so these are different metrics.
- 21 hidden white fills on icon frames; no visible fill difference in current render.
- 49 other:27 names,6 zero-letterSpacing units,3 icon-frame clipping flags,1 lock,
  8 SVG fallback fields on two records,4 unused zero-vs-one side stroke weights.

Regression A/B used detached HEAD1c2d44a in a separate worktree. 汇总 compared-node
difference sets/counts remain identical (deep1323,geometry182,transform108,font90,
paint7,missing0,extra504); its extra temporary master24:664 now consumes metadata
and records inactive spacing/padding0 instead of10 (layoutMode NONE,unchanged
identity/reference/subtree). 0909 remains41 records and all comparisons0.
Only these three MG fixtures are present under the active test directories;
09008 historical numbers were not rerun. Two builds pass;68/70 tests pass, with
only the same two HEAD failures (visibility mask default and container padding).
Eleven added regressions cover decoder fields, sparse inheritance, slim text,
actual typography replay, and boolean paint precedence.

Decoder/layout/typography/boolean changes require reimport for other existing
imports. This file's two repaired pages already use the final build and need no
further reimport. Font availability can be retried with the plugin's「刷新字体」
after the corresponding fonts are installed; this patch does not install fonts.


## 2026-09-15 · 0915 ZIP follow-up: SVG padding, mirror and duplicate shadow

User reproduction page `1:6799` (with component page `1:7224`) uses the same ZIP.
Against image, two 诚信管理 tab backgrounds were flattened/mirrored incorrectly.
Source IDs `22:1881` and `22:1878` use `svgMissingRegions`: the API network has no
regions, so SVG is necessary to retain the closed, rounded fill contour.

The importer previously resized the entire SVG viewport to198×42. The light tab's
SVG viewport is230×74 including shadow padding, with a198×42 path offset9/12;
resizing shrank its actual path to170.452×23.838 and moved the boolean bounds.
The dark tab's SVG path already has a mirror, which combined with the outer source
transform into two mirrors. Source effects were also assigned to the wrapper in
addition to the shadow already on its child.

`appliers/svgFallback.ts::unwrapSingleVectorSvg` now promotes the single SVG vector
before ordinary property application, only for `svgMissingRegions` when its size
and linear transform match the source local coordinate system. Compound SVGs and
ambiguous coordinates keep the previous path. The source layout/effect setter
then applies once to the actual vector. `propertyApplier.ts` preserves SVG-derived
regions/curves instead of overwriting them with the known-incomplete API network.
No MG decoder or source ZIP edits; no re-export required.

| Actual canvas check | Before | Final fresh ZIP import |
|---|---|---|
| Light-tab path dimensions |170.452×23.838|198×42|
| Light-tab Y in screen |180.189 wrapper plus6.811 child|187|
| Dark-tab mirror applications |2|1|
| Light-tab shadow assignments |wrapper and child|one vector|
| Page descendants |405|403 (two SVG wrappers removed)|

Final local plugin import succeeded:2pages/466source layers,27missing-font text
nodes. Delivery pages `1:7285`「页面_zip_修复0915」 and `1:7710`「组件_zip_修复0915」;
three roots `1:7286` 名录库, `1:7472` 事项评价, `1:7600` 诚信管理. Original user pages
retained. Final tabs `1:7641` and `1:7644` are editable VECTOR nodes, both198×42;
transforms are[[-1,0,375],[0,1,187]] and[[1,0,0],[0,1,187]] respectively.

All three image/ZIP/MG comparisons inspected. Eleven background/card/button/tab
color samples equal the MasterGo image exactly. Full-image mean absolute RGB
error:名录库0.63/0.60/0.56,事项评价0.42/0.41/0.42,诚信管理3.57/3.53/3.47 (0–255 scale).
The last screen still differs in text weight due to unavailable fonts; these are
not pixel-identical claims. Component screenshot is pixel-identical to the prior
ZIP baseline. No component MasterGo image was supplied, as requested by user.

Both builds pass.71/73tests pass (same2existing visibility/padding failures);
three added tests cover shadow padding, mirrored paths and conservative fallback.
0915,汇总,0909 compare diff arrays are exactly unchanged from the immediately
preceding MG-fix state (deep831/1323/0). They cannot validate SVG rendering, which
was checked in the live import above. This patch does not modify native decoding,
so a second HEAD worktree A/B would compare the earlier MG patch rather than this
SVG-only change and was not needed.

The two repaired ZIP pages need no further action. Other already-imported ZIP
pages require reimport with this build; the existing ZIP package can be reused.
Font availability can be retried through「刷新字体」after installing those fonts.

## 2026-09-19 · Connector text fallback

Inputs: `测试集/地面站设计草稿_优化改版过程中的需求.mg` and
`测试集/日常需求 -徐炜楠_车机体验度量.mg` (no baseline ZIP supplied).
Both decode and validate successfully. Original live imports failed with
`expected=47186, actual=47182` and `expected=646, actual=645` respectively.
The missing records were four connector text children (检查成功、检查失败、
收到检查开始反馈、停止失败) and one connector text child (七宗罪).

Per the requested policy, the importer keeps only the connector VECTOR and
appends `_text in line: {TEXT}` to its source name. Multiple direct text labels
are joined with ` | ` in child order. Text content, including line breaks and
empty strings, is preserved; no separate text nodes are created. Consumed text
records count toward processed source records so the strict page/session
checks remain intact. Missing records, non-text children and malformed text
subtrees are not silently counted as processed. Instance child overrides also
refresh the suffix from their own label records.

Native decoding, input files and package record counts are unchanged. Both
plugin builds pass; 74/76 Node tests pass, including three new fallback tests.
The two existing `mgPackage.test.js` visibility/container-meta failures remain;
that test and its decoder are unchanged from HEAD. The offline production
traversal reproduction now completes for both pages with their original source
record counts.

Fresh imports of both files complete in Figma file `4jw0wDUFElxyrciBTHOt9l`.
MCP verifies all five affected nodes are VECTORs without children and have the
requested suffix: `连接线 2_text in line: 七宗罪`, `连接线 6_text in line: 检查成功`,
`连接线 7_text in line: 检查失败`, `连接线 5_text in line: 收到检查开始反馈`, and
`连接线 10_text in line: 停止失败`. The two temporary verification pages and their
imported text styles were removed after checking. Existing documents require
reimport with the rebuilt plugin to apply this fallback.

## 2026-09-20 · Correct stale visibility/container test fixtures

The two previously reported failures were outdated test expectations, not newly
confirmed decoder defects. The visibility test's explicit `0x04` mask assertion
already passed; its second assertion omitted the mask and expected visible in
the default full-editor mode. Such stubs inherit slot visibility (see the
0711-3 rules in `MG_DECODER.md`). The corrected test covers both hidden and
visible slots while retaining the separate explicit-mask check.

The absent-padding fixture used `01 01` (FRAME) but expected BOOLEAN_OPERATION.
It now uses the documented group-like discriminator `01 00` followed by Boolean
kind `02 01`. A separate test distinguishes FRAME, GROUP and BOOLEAN_OPERATION
and checks missing padding for all three, plus FRAME clipping preservation.
Decoder behavior is unchanged. All 80 Node tests pass.

## 2026-09-19 · 0920 second-pass fixes, live validation incomplete

The user's reimport (`24:9467`, file `qlPpuWdcVGguMjYMPtmOmk`) confirms wrap
restoration, but `_image` comparison still shows missing chart plots and shifted
form labels. Structural instance fallback now preserves incompatible subtrees as
editable frames (15 records), and absolute MAX/AUTO label boxes retain their
source primary-axis size. Both builds pass; 87/87 Node tests pass. Full compare
residuals remain 0920: deep 1429, geometry 166, transform 53, font 3, paint 4;
0806: deep 1280, geometry 182, transform 108, font 90, paint 5.

A real desktop-plugin import was attempted with the rebuilt bundle, but progress
stalled at 532/4011. CUA subsequently repeatedly returned `elementHasNoFrame`;
MCP confirmed the new page contained only 32 temporary component roots, without
business artboards. That incomplete verification page was removed. Existing four
comparison pages were preserved. These changes are NOT yet visually verified by
a completed reimport. Remaining reported differences include dropdown icon,
button sizing and background appearance; passing offline checks is not evidence
of visual parity.


## 2026-09-19 · 0920 chart overlay follow-up, reimport pending

Latest user page: 26:13956 (`页面 1_mg 3`); target 26:17514. Bars now exist,
but the plotting layer participated in auto-layout instead of overlaying the
axes. Nested trailer 2e inheritance plus UI/instance positioning replay fixes
six decoded discrepancies. 0920 deep 1429 → 1423; all other named counts remain
unchanged, missing records 0. 0806 deep 1280 and digest ae09e124 unchanged.
88/88 tests and both plugin builds pass. Full reimport was not completed:
desktop automation could not open an interactive plugin panel. Plot width and
legend height still require screenshot validation against `_image`/`_zip`.
The user's existing comparison pages were not edited.

### 2026-09-19 — 0920 visual follow-up (offline verified; canvas pending)

| Fixture | Missing | Extra | Geometry | Transform | Font | Paint | Deep props |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0920 before this follow-up | 0 | 1100 | 166 | 53 | 3 | 4 | 1423 |
| 0920 after this follow-up | 0 | 1100 | 166 | 53 | 3 | 1 | 1612 |
| 0806 before this follow-up | 0 | 504 | 182 | 108 | 90 | 5 | 1280 |
| 0806 after this follow-up | 0 | 504 | 182 | 108 | 90 | 5 | 1272 |

0920 now carries 215 native `layout.minWidth` values missing from the historical
ZIP. Excluding only that new field, deep differences decreased to 1397 (26 fewer).
The raw deep total remains reported above. Seven changed line-height records
match ZIP; no changed line-height record regressed. The remaining paint mismatch
and other historical residuals are not declared resolved by this change.
Desktop reimport and `_image` visual acceptance are pending.

Validation: 92/92 Node tests pass; both plugin builds pass; `git diff --check`
passes. Added focused regressions for computed AUTO line height with a missing
font hash, all eight image adjustment slots, minimum-width decoding/slim
transport, and stroke-only single-child boolean promotion. The desktop plugin
shell opens but its iframe content is unavailable to automation; real import
remains blocked pending restoration of the interactive Figma window.

### 2026-09-19 — final desktop validation of the reported 0920 issues

The previous canvas-pending status is superseded by three successful real desktop
plugin imports (each reported 1 page / 2911 layers). Final result:
`页面 1_mg 7`, page `35:34208`, roots `35:35318` (list), `35:36157` (form),
`35:37029` (detail), in file `qlPpuWdcVGguMjYMPtmOmk`.
Intermediate pages from this run were removed; existing user comparison pages
remain intact. No canvas patches were applied to the final imported result.

Confirmed against all three `_image` screens:

- Filter/list/form action buttons are 74px wide; form footer also matches.
- Sidebar 经营 outline is present; sidebar wrapping and form label alignment hold.
- Legend text is AUTO / 17px, rather than 10px.
- Curve plot is 516 × 362 with its source aspect; bars meet the zero baseline.
  Both colored curve bounds and bar bounds match the image screenshot exactly
  at integer-pixel bounds. Restoring the plot must be followed by restoring its
  inner fixed auto-layout sizes, otherwise bar rows move up 16px.
- Gray gradient mask-fill twins are absent, restoring the pale header.
- The 进行中 text uses the default collection mode's cyan.

Final offline counts: 0920 paint mismatches **0**, deep props **1609** (including
215 minWidth fields absent from old ZIP; other-field total 1394), missing **0**.
0806 remains deep **1272**, paint **5**, missing **0**, digest **8b7edd52**.
**95/95 tests pass**, both plugin builds pass, `git diff --check` passes.

Pixel-equivalence is not claimed: header RGB samples still differ by 2–4 levels
(maximum 6 in the sampled header region), and text/vector edge rasterization
varies between the two renderers. The header sample region mean absolute RGB
error is (2.678, 0.251, 0.981)/255; chart region is (1.254, 0.659, 0.445)/255.
These small rendering residuals are distinct from the fixed mask overpaint,
missing outlines, geometry changes, or wrong token color. Historical structural
residuals remain tracked above; this pass does not declare global decoder parity.

Local visual evidence from this run is in `/tmp/mg-visual-final/`: `compare-0.png`
(list), `compare-1.png` (form), `compare-2.png` (detail), reference left / import
right. The durable comparison is the final Figma page linked above.

### 2026-09-19 标签对齐补充

完整实例 stub 的 transform 省略零轴修复后，本次运行：0920 geometry=157、transform=44、deep props=1591；0806 geometry=180、transform=106、deep props=1268。两套 missing/type/parent/index/child-order 均为 0，其他指标未变。96 项测试及两端构建通过。历史残差仍存在，不表示全量属性完全一致。

实际插件重新导入成功：`页面 1_mg 8`（35:38256），目标标签 `35:40709` 与单选项容器均 y=0、height=22；已截图并与 `_image` 原图核对，5 px 上移消失。

## 2026-10-01 · 测试1001（本轮已验证，剩余限制未解决）

输入：`测试集/测试 1001-20261001-003456.mg` 与同时间 ZIP；
原生图片基准位于 Figma `sZEU0b2qXuVtssiBRyeTkY` 的 `1:54275` 页。
本轮保留开始时用户已有的0930修改。

原配对 compare 实跑：missing 63→0，extra 9824不变，type/parent 0，
index 4→0，childOrder 1→0，geometry 276→279，transform 208→211，
font 5不变，vectorNetwork 14→12，paint/effect/text 0，deep props
126573→126977。新增3处几何/transform差异均为找回的缺失子树；没有
原本已存在节点的几何差异新增。deep 仍以 min/max null 对省略、locked、
layoutWrap/counterAxisSpacing 等未一致字段为主；compare 退出1不是全通过。
无ZIP的「插件测试 汇总」前后2页/1631条记录，ID SHA-256
`3010295278f7ef270ca10e6df5cee53fe5abdbfe64f7cc0ef88a547a7bb16ebe` 不变。
其他历史配对样本本轮不可用，没有引用历史计数作为本轮结果。

修复：Connector端点误识别为记录边界导致丢63条；COLUMNS/STRETCH
网格解码及发送/接收字段贯通；显式 mask visible 位优先，消除图表黑色
渐变补漆；多guide连线路径；连线向量在auto-layout中设为ABSOLUTE。
首轮真实导入每份22232层，9个根布局均保留；MG网格5个，新ZIP网格1个。
Computer Use 续查源1:3变体也显示「24列 自动」，而API ZIP对应值为空；
确认不是源配置缺失，仍需排查源端API/样式读取。不据MG结果声称ZIP恢复5个。

后续修复普通容器内AUTO子层约束拉伸（边框48变96）和回折连线的节点
间隙布线，129项测试通过，两端构建通过。ZIP最后一版已真实导入至 `10:28640`（`这个页面有内容1_zip_修复验证1001_v2`），
三块描边224×48恢复、右侧回折线按节点间隙布线，整页截图复核。MG同版真实导入至 `10:50886`（`这个页面有内容1_mg_修复验证1001_v2`），
22232图层、9根布局及5个24列网格通过核查，整页已截图比对。
原始三页保留，本轮三个中间验证页已清理。MG391/ZIP309个文本仍报缺字体。
仍有ZIP手动guide信息缺失、字体缺失及历史deep差异。尝试补导connector
SVG导致MasterGo宿主memory access out of bounds，实验已撤回，未保留
取消大文件SVG限制的改动。旧ZIP无法凭端点精确恢复任意手动折线路径。

### SendToFigma 导出续修（真实导出与重导入通过）

网格缺失已定位为宿主惰性解析：选择节点并让出一次事件循环后，5个组件均可读到
24列配置，非gridStyleId遗漏。新发送端增加局部预加载与finally选择/页面恢复。
连线采用扫描阶段的有界SVG缓存，绕开批量序列化后的宿主内存高峰；接收端保持
逻辑尺寸并补偿render bounds偏移。该路径针对direct-zip扫描流程；分包中继路径
未增加额外整树扫描，仍使用原折线降级。带标签、旋转/镜像、非全不透明或直线
连接线继续使用原路径；缓存达到2MiB或单条128KiB上限时也保留降级。

本轮完整direct-zip实际导出成功：22232层、0图片，文件
`测试集/mastergo2figma-测试1001-export-fixed.zip`。对旧API ZIP：missing/extra均0，
仅5个layoutGrids字段和4个connectorSvg字段变化，其余props完全相同。
五个组件均为24列/槽宽20/边距0/FF3D00 12%；四条SVG为两条手动guide连线
及右侧两条回折线。135项自动测试、两端构建通过。

最终Figma验证页 `16:82954`（`这个页面有内容1_zip_导出修复1001`），
22232层、9个根的坐标尺寸不变，5个24列Layout Grid完整，4条SVG轮廓均
通过实际插件导入为可编辑矢量子层。两条手动绕行线不再穿过节点；其逻辑
框1076×112和548×402不变，内部原生轮廓偏移(-1,-1)。整页截图复核。
仍报309个文本节点缺字体；本轮没有更换字体。分包中继与旋转/带标签等
不满足SVG条件的路径保持原有降级，不声明任意文件全量像素一致。

## 2026-10-12 · 测试文件（接收端圆角修复，待用户验收）

配对原生 MG、SendToFigma ZIP 与 7 张原生 PNG 位于本地 Downloads/测试集 1012，私有资产未入库。
容器 field 04 四角顺序确认是 TL/TR/BR/BL；交换此前错误的底部两角映射，仅修改容器分支。
本次 compare 29/29 层，具名差异均 0，deep props 183→171，消除 12 条圆角差异。
剩余为 min/max 尺寸 null/省略 116 条、layoutWrap/counterAxisSpacing/layoutGrids 各17条、fontWeight 4条，compare 仍退出1。
可用0806汇总配对回归 deep1278→1274，无新增差异；missing0、extra504、geometry180、transform106、font90、paint5，其余具名项0，均无回退。
155项测试与两端构建通过。

Figma文件 `PZYrDBjHyXNguppPJf3gi8`：初始三页保留（MG2:2、ZIP2:32、image4:2）。
最终实际插件重导入 MG `2:83`、ZIP `2:113`，均29层/7根层；API读取的节点类型、几何、圆角、文字和当前字体完全一致。
7根原生PNG覆盖与几何已核验，两页全页截图对照原图确认圆角方向恢复。两页各4个文本仍缺Segoe UI Regular，当前回退Inter Regular；不声明文字像素完全一致。
MasterGo已退出；待用户Gate7确认。无导出端改动。

## Alphanumeric document namespaces (2026-10-12, 中转2....)

Native colon IDs have nonempty ASCII alphanumeric tokens on BOTH sides of `:`;
the document namespace is not limited to digits. The paired single-page export
uses `po33:71244` for canvas roots and `ct32:20617` for library paint references,
with slash-composed instance descendants following the same segment grammar.
Keep colon-only auxiliary tokens as a separate accepted form. Node/header, paint,
effect, font/style, run-reference, variable and residue scanners must share this
namespace allowance; otherwise valid page-owned roots are invisible. Raw root
header: `01 po33:71244 00 03 a0 00 04 <name> … 1b 0:2 00 1c 07 …`.
The change preserves record framing and printable sort-code constraints. Current
paired comparison: 2374/2374 expected records, no missing/type/parent/index/child
order mismatches; 95 dependency extras, 13795 deep prop differences remain under
investigation. Actual Figma reimport and native-image comparison remain pending.

### Native text mode 11 and snapshot truncation (2026-10-12)

The TEXT object's leading `03 0b` maps to `TRUNCATE_AND_AUTO_HEIGHT`: all 12
canvas records with that byte in 中转2.... match the paired ZIP mode. The native
decoder previously interpreted it as WIDTH_AND_HEIGHT; the common text applier
also passed the unsupported MasterGo enum directly into Figma. Both paths now
retain the full editable string in the exported fixed box with ENDING truncation,
like mode 3/TRUNCATE. The v2 package does not carry the source automatic-height
line limit, so this is a snapshot replay, not dynamic line-limit equivalence.
Stable source PNGs show these table fields remain one line rather than expanding
the entire stored poetry/description. Automated decoding and API-rejection tests
cover the path; final actual reimport remains pending.

### 1012 final local and canvas verification

Both receiver builds and 158 Node tests pass; current stable pair has 0 missing,
0 type/parent/index/child-order mismatches, 95 required temporary library records,
and 13783 deep-prop differences (default min/max/wrap/grid fields dominate).
The actual MG and ZIP imports each retain 13 canvas roots / 2374 layers after
library cleanup. All 13 native PNGs are placed in the image page. Source auto-layout
reflow during selection changed five root heights; separately saved stable assets
and source AX confirm those sizes, and the originals remain preserved.
The 12 automatic-height truncating texts now retain their exported boxes/ellipsis
in real reimports; screenshots show the long sidebar descriptions no longer spill.
Missing Alibaba PuHuiTi 2.0 Regular/Bold remains (plugin counts 504/514). A distinct
non-font residual is the 试听数 card: native hue is pink, both imported paints are
blue. SendToFigma image truth enrichment excludes containers/multiple fills, and
this CROP paint lacks a ZIP transform plus carries unsupported hue. Export-side
expansion is a candidate pending user authorization, not implemented. The native
MG also retains crop data whereas ZIP omits it. Do not claim all deep diff is zero
or invoke the only-missing-font early completion branch. Final visual acceptance
and export-side decision remain with the user. Private artifacts live outside
the repository in Downloads/测试集 1012 2; final Figma file 3wT3bian5YLQxyiuIDRTpn.

### 1012 exporter follow-up — implemented, awaiting manual native test (SVG bake claim corrected below)

The user accepted the disclosed receiver result and authorized the image export
optimization. `enrichImagePaintTruth` now visits visible IMAGE fills individually.
For containers/multiple fills, a temporary native rectangle with the source
paint and the same local width/height exposes only that paint's adjusted image
and CROP matrix. **Corrected after actual export:** SVG embedded pixels were unadjusted; this first approach did not bake hue. See the native PNG follow-up. Paint opacity is
preserved and baked filters are cleared to avoid applying them twice. Original
children, other fills, corners and effects remain editable. Temporary probes are
removed in finally, recoverable per-paint failures preserve the original paint
and allow the next image to run, while OOM propagates after cleanup. Existing
12 MiB SVG and 16 MiB total-derived-image limits remain. Hidden paints are skipped.

164/164 Node tests and both plugin builds pass. The current Figma verification
pages still come from the old stable 13-49-01 ZIP/MG, so their blue card has not
changed. A new native export was not run. Manual verification must re-export the
same source snapshot, retain the old ZIP, import the versioned new ZIP, and check
`po33:72198` 试听数 against native image root 013: pink hue, crop alignment,
retained editable labels/children, other fills and opacity, and no leftover
`__MasterGo2Figma image paint probe` nodes in the source. Ambiguous SVG patterns
still retain the original paint with diagnostics rather than guessing.

### 1012 native export verification — SVG/rectangle assumptions corrected

The user explicitly requested automated native export verification. Actual
MasterGo exports disproved the first SVG hue-bake assumption: embedded image
pixels remained blue. A fresh rectangle also lost private CROP state and
rendered only one nontransparent pixel. These first two exports are diagnostic
failures, not passing results.

The final implementation clones the original node to preserve private crop
state, isolates the target image paint, removes cloned descendants/strokes/
effects, and exports native PNG when hue is nonzero. For the sole visible paint
the fill array stays untouched; this is necessary to retain crop. Only the paint
is rasterized; the source node's text and children stay editable. The temporary
clone is removed in finally. Crop-only recovery retains the SVG path.

166 tests and both builds pass. The real final 14-34-34 ZIP has 2374 records /
13 roots / 4 assets; compared with the old 13-49-01 ZIP only po33:72198 changed.
The derived PNG is pink, 272×130, with identity imageTransform and no double
filters. Source card PNG after export exactly matches the original SHA256, and
its geometry remains x2412/y-60141/272×130. MasterGo safely exited.

Real Figma import into 3wT3bian5YLQxyiuIDRTpn: final page 3:12509, card 3:14942
is FRAME with 2 direct children and 9 editable TEXT nodes; pink hue is restored.
The accepted missing-font differences remain (514 reported; card auto-layout
height 118 vs source 130), so this is not a full pixel-equality claim. Original
MG, old ZIP and image baselines remain. Awaiting user's new-card confirmation.

## 2026-12-08 · 组件错误页

本轮使用同一个单页 MasterGo 快照保存原生 MG 和 SendToFigma 全页 ZIP。实际 Figma
导入两侧各保留 32 个顶层图层。MasterGo PNG 对照页覆盖全部 32 个根层。其中 26 个大画板
按原像素拆成分片，Figma 中所有 63 张图片的像素尺寸与图层尺寸一致。一个独立标题保留
原生 PNG 与 SVG 栅格边界相差 1 px 的取证例外。

- MG 的 30 个版本标题实例读取自身的固定主轴覆盖，保留实例语义。「底部 Tab Bar」
  的标题由 779 px 恢复到源 2910 px，实际位置为 `(0, 0)`，高度为 180 px。
- 修复重复 family 的 PingFang Regular 条目和两个省略 family 字段的计算条目。桌面
  插件的 MG 字体警告由 239 减至 57。真实 Figma 树上「分享」为 20 px / 20 px，
  「提示气泡」中的提示为 22 px / 32 px，均使用 PingFang SC Regular。
- 当前样本 `Missing 0`，`Extra 3656` 均属于库母版子树。Deep props 差异
  33274 → 33127，字体比较 116 → 7，余 7 行为 PingFang 字体族或字重拼写；
  几何 133、变换 107、paint 12 仍需按真实画布判断。现有「插件测试 汇总」成对样本
  的差集保持不变。Node 测试 210/210，两端构建通过。
- 原始 ZIP 的 620 个实例记录都没有 `mainComponentId`，进入 Figma 时为可编辑的
  普通容器，连接线的原生 SVG 通道仍可使用。导出端候选是从实际实例引用补齐对应母版
  和引用字段。接收端现有数据无法恢复 ZIP 缺少的组件关联。

最终构建在桌面分别重导入 MG 和原 ZIP，两次均显示处理 6172 个图层。对照查看
30 个画板与两个独立标题。ZIP 报告 37 个字体缺失，MG 另有三条连接线以向量
折线还原。保留局部几何和画笔结构残差及缺失字体，等待用户确认整体效果。

### ZIP 实例与母版引用续作

SendToFigma 从 MasterGo 的实例读取母版。同一导出页或分包内的画布母版直接使用其记录
ID；范围外的母版按页补齐实际引用的组件子树，使用独立记录 ID，支持选页和分包分别导入。
母版不可读取时保留实例图层树。新版接收端在导入会话结束后将补入的母版移至「导入的组件母版」
页。结构或子层图片覆盖无法在 Figma 实例上重放时，保留完整可编辑的图层树。

模拟 MasterGo 导出与 Figma 文件准备验证了同页母版、选中图层导出、分包边界、嵌套依赖、
缺失母版、结构和图片覆盖回退，以及 ZIP 母版页的保留与回滚。全量 Node 测试 215/215，
两端构建通过，两组成对样本的对比差集保持不变。

等待用户以同一 MasterGo 快照导出新版 ZIP 后手测。当前 Figma 的 ZIP 复验页来自原始 ZIP。
优先对照「底部 Tab Bar」里的「组件专用/版本标题」和一组普通组件实例。确认有可导航的
主组件、页首 2910 × 180、设计页保持 32 个顶层图层，并核对其他卡片与原生图片页。
