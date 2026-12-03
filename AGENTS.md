<!-- RDFZ lesson integration -->
# 智慧食堂课件接入说明

本仓库采用 shared 静态前端接入，schoolData=true、bridge=false、useRuntime=false。package.json 的 build 脚本调用 Vite；三个 HTML 入口分别生成 build/index.html、build/dashboard/index.html 和 build/nutrition/index.html。public/data 中的课堂样例由 Vite 复制到产物 data 目录，不需要运行预测、串口采集、数据库或 Python 数据生成服务。仓库未提交包含这三个页面的完整编译产物，不能直接发布引用 JSX 的源页面。

vite.config.js 优先读取平台 NEXT_PUBLIC_BASE_PATH，并规范为目录基址。构建插件在 HTML 转换前为三个入口引入 src/lesson-host.js，由 Vite 编译并发布。发布范围是 build，不包含仓库文档、原始数据、服务脚本或归档。

## 导航

src/lesson-host.js 在首页挂载阶段为两个卡片生成真实 href。无尾斜杠的课件入口按目录解析，显式 index.html 按文件所在目录解析，均保留当前教师前缀。子页原有 ../index.html 返回首页、总控中的 ../nutrition/index.html?role=admin 跳转保持不变。普通入口与教师入口的往返路径已按源码推演；未执行浏览器测试。

## 身份与原有演示

README 明确随站数据为脱敏或虚构样例、消费流水为模拟数据、登录和家长推送用于演示。营养模块的本机样例账号、统一演示密码、管理视图、报表下载及 localStorage/sessionStorage 行为保持原样；它们不代表宿主身份、教师授权或云端同步。当前没有真实按身份提交、读取私有数据或发送给教师的业务，未新增登录按钮、后台或结果页面。

宿主登录预留函数位于 src/lesson-host.js，通过 window.RDFZLessonIdentity 暴露。例如未来在用户点击受保护业务按钮时调用 window.RDFZLessonIdentity.requestLogin()，调用后立即停止本次业务，等待身份确认后让用户继续操作。每次调用仅向当前 frameElement 派发一次 rdfz:lesson-identity，不在启动、刷新、样例记录或收到身份快照时弹出登录。

读取当前状态使用 window.RDFZLessonIdentity.getIdentity()，返回 {confirmed, student}；重新确认使用 await window.RDFZLessonIdentity.confirmIdentity()。模块通过当前挂载根的 _identity GET 获取身份，先注册 message 监听再异步读取。消息同时校验父窗口来源和同源 origin，按身份字段值去重；首次快照和身份变化清空旧缓存并重新读取，取消旧请求且丢弃迟到响应。失败保持未确认，不阻塞原页面初始化、导航和样例交互，不刷新 iframe。快照仅用于通知，不能作为业务授权依据。

未来新增真实学生数据业务必须由服务端校验 context.student/context.teacher 和权限，确认身份后使用 context.dataScope.dataRoot 隔离数据、附件与缓存。不能把平台学生直接映射为现有模拟账号，也不能把 role=admin 查询参数作为真实教师授权。

## 模型

当前教学流程没有在线模型调用；排队预测使用随站样例 JSON。未来若增加请求驱动的模型业务，应建立真实服务端请求上下文，通过官方 SDK 的 runtimeServices.chatCompletion({messages,maxTokens,timeoutMs,signal}) 调用并读取结果 content；流式业务使用 chatCompletionStream。图像消息使用 {type:'image',image:{data,mimeType}}。不得在浏览器暴露供应商密钥，也不得把请求服务对象留给后台定时任务。

本次只进行了只读源码检查和路径推演，未安装依赖、执行仓库脚本、构建或运行浏览器测试。
