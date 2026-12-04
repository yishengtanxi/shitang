<!-- RDFZ lesson integration -->
# 智慧食堂共享课件接入说明

当前采用 shared 静态模式：schoolData=true、bridge=false、useRuntime=false。优先发布已经提交的单文件成品，无需运行 package.json 的 build。仓库另有 Vite 多入口流程，实际脚本为 build，产物目录为 build；本配方不使用该流程，也不修改其配置。

## 发布与导航

站点目录为仓库根，入口为 index.html，仅附带 dist/智慧食堂总控大屏.html、dist/营养模块.html 和 lesson-identity.js。不要发布整个 dist、ZIP、文档、原始数据、配置或服务代码。两份完整成品保持原样，不以读取片段替换文件。

首页在挂载阶段为两张卡片生成真实 href。无尾斜杠挂载根先按课件目录解析；显式 index.html 入口按所在目录解析，保留教师共享或班级挂载前缀。两份成品同处 dist，使用实际文件名互相导航：总控进入营养模块时保留原 role=admin 演示参数，营养页返回智慧食堂总控大屏.html。浏览器返回可回到入口页。没有依赖目录自动补 index.html 的导航。

成品内嵌脚本、样式、图标、图表和数据。总控尝试读取其所在目录下的 data/*.json，失败后使用完整内嵌数据；冷链轮询失败保留原展示。这些可选数据请求不要求发布额外数据，也不连接 Python、串口、SQLite 或预测后台。

## 身份与本机记录

教学内容使用虚构学生、模拟流水与演示权限。营养页一卡通号、统一演示密码、role=admin、demo 参数与本机 session 均属于原有演示流程，不是平台身份，不授予真实业务权限。保留主题、本机演示会话和现有匿名展示行为；没有平台个人数据上传或同步，不创建账号、登录按钮、结果页或后台。

lesson-identity.js 随入口发布，首页只加载模块，不自动读取身份或请求登录。大型单文件成品无需为当前无身份业务的流程加载它。未来可在模块脚本中相对该页面引入：首页使用 ./lesson-identity.js，dist 中的页面使用 ../lesson-identity.js。

未来显式调用示例：

```js
import { requestLessonLogin, readLessonIdentity, getLessonIdentity } from './lesson-identity.js';
// 在已有用户主动登录按钮的事件中调用一次：
loginButton.addEventListener('click', () => requestLessonLogin());
// 初始化或重新确认身份；不得由结果回调再次打开登录框。
const state = await readLessonIdentity();
const refreshed = await readLessonIdentity({ force: true });
const cached = getLessonIdentity();
```

readLessonIdentity 返回 {confirmed, identity}，identity 保留宿主 _identity 接口实际 JSON 响应，不假设其未规定的字段结构。该函数从模块所在课件根读取 _identity。监听器在异步读取前安装，校验消息来源与同源条件，对身份快照按字段值去重。首次快照及切换或退出会使缓存失效、中止旧请求并重新读取；迟到响应被丢弃，不刷新 iframe，也不请求登录。

未来界面应监听 lesson:identity-invalidated 清除旧用户显示与请求，监听 lesson:identity-confirmed 后读取 getLessonIdentity。身份未确认时，受保护主动操作调用 requestLessonLogin 并停止本次操作，让用户确认后重新操作；普通展示始终可用。读取失败应在原业务界面处理，不能阻断导航。消息与浏览器缓存都不能代替服务端授权。未来新增按身份提交时必须引入服务端桥接，按每次请求的 context.student/context.teacher 校验权限，并在身份确认后使用 context.dataScope.dataRoot，不能用演示姓名、邮箱、账号或前端 ID 认领数据。

## 模型预留

当前可达流程没有在线模型调用；推荐、营养分析与 AI 分流文字来自已提交的演示数据与规则。lesson-model.server.js 提供 completeLessonModel(runtimeServices, messages, options)，当前不执行，不向浏览器打包，不列入 publicFiles。

未来启用时需要服务构建，使用官方 rdfz-runtime/server.cjs 的 startLessonApplication，并将 SDK 打包或复制到发布后入口实际可解析的位置。在已经鉴权的有效业务请求中调用：

```js
const content = await completeLessonModel(runtimeServices, [
  { role: 'user', content: '请解释这份营养报告。' }
], { maxTokens: 1024, signal: request.signal });
return Response.json({ content });
```

其中 runtimeServices 和 request 必须来自当前 startLessonApplication 处理函数。封装读取模型结果的 content；不指定供应商模型名或 temperature，不保存密钥，不复用已结束请求的服务。图像消息使用契约的 {type:'image',image:{data,mimeType}}。当前保持免构建静态配方，不新增模型请求或服务。

## 检查范围

已只读检查根入口、Vite 配置与 React 包装入口、web 源脚本、两份单文件成品的资源引用、跨页链接、身份演示及数据回退。按实际文件 URL 推演普通和教师挂载路径。未执行仓库脚本、安装依赖、构建、启动服务或浏览器测试。
