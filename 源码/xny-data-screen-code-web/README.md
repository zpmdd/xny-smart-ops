

### 技术说明

| 技术        | 说明                  | 官网                           |
| ---------- | --------------------- | ------------------------------|
| Vue        | 前端框架               | https://vuejs.org/              |
| Vue-router | 路由框架               | https://router.vuejs.org/      |
| Vuex       | 全局状态管理框架        | https://vuex.vuejs.org/        |
| Element    | 前端UI框架             | https://element.eleme.io/      |
| Axios      | 前端HTTP框架           | https://github.com/axios/axios |
| vue-ls     | 前端存储               | https://www.npmjs.com/package/vue-ls |
### 项目结构
| 目录        | 说明                   |
| ---------- | --------------------- |
| api        | 存放页面请求的方法与url                |
| assets | 存放静态资源图片与scss                |
| components       | 放组件首字母大写例如:HelloWorld        |
| config    |   index.js 在本地运行时切换环境使用              |
|     |   proxyConfig.js 代理相关是否开启本地跨域              |
|   page  | 页面文件夹           |
| router     | 路由存放               |
|      | routes文件夹下模块化加载 命名以 xxx.router.js方式               |
|      | hooks存放beforeEach钩子函数 功能划分               |
|  store    | vuex文件夹               |
|      | modules文件夹 按功能模块化处理               |
|      | action-types所有操作方法,常量统一管理               |
|   utils   | 工具方法              |
### 安装依赖
  npm i 
### 开发环境运行
npm run dev   
开发环境运行不同环境,在config>index.js中修改local的值

### 生产环境打包
npm run build:prod

### 测试环境打包
npm run build:test

### 接口域名配置
  - 在config>index.js中配置不同的环境   
  ```
  const baseUrlObject = {
    'prod': '', // 生产环境
    'test': ''  // 测试环境 
  }
  ```
    
### 请求 / 响应全局处理
  - 文件位置：
    src/api/request.js
  - 请求：
    全局设置token请求头
    ```
      const token = Vue.ls.get(ACCESS_TOKEN)
      if (token) {
        config.headers['Authorization'] = token // 让每个请求携带自定义 token 请根据实际情况自行修改
      }
      return config
    ```
    全局抛出请求错误
    ```javascript
      return Promise.reject(error)
    ```
  - 响应
    全局统一处理接口错误


### 请求取消拦截
    ```
      var CancelToken = axios.CancelToken;
      var source = CancelToken.source();
      axios.get('/user/12345', {
        cancelToken: source.token
      }).catch(function (thrown) {
        if (axios.isCancel(thrown)) {
          console.log('Request canceled', thrown.message);
        } else {
          // handle error
        }
      });
      source.cancel('Operation canceled by the user.');
    ```

### 三页大屏

全国和陕西通过同源 `/api/mapData/liveOverview` 按登录账号的项目名册汇总。全国读取全部授权项目，陕西使用省行政编码筛选。标准云表按物理计量点去重，集中式场站总表优先，统计期采用北京时间。日、月表缺报时显示有读数的部分。储能充放和充电桩各自统计累计电量，历史抄表在对应指标名称中显示日期。

数据库电表按主接口的 `asOf` 判断统计期。独立采集场站按本次授权遥测响应的 `serverTime` 判断业务日期，以同一响应的 `receivedAt` 判断读数归属，口径与场站详情一致。各来源跨日时，日、月汇总取当前授权且已接入的发电来源中最新的业务日、月，其他期间的电量按缺测处理。累计电量及其估算收益仍按各站有效累计读数计算。

主站从工作目录的 `overview-projects.json` 读取特殊计量配置，可用 `screen.overview.catalog` 指定路径。JSON 以项目 ID 为键。常规云表和有明确映射的储充读数自动纳入。按场站资料配置 `capacityMW` 和每千瓦时参考电价 `tariff`。南瑞全站表使用 `stationDeviceId` 与经核对的 `stationUnit`，独立网关使用同源 `telemetryKey` 和 `telemetryStation`，储充站总表可指定 `flowDeviceId`。项目档案优先使用主库设备，独立网关项目尚无主库设备时读取其点表登记数。陕西地图的韦家庄卡片与椿丰共用联系人。仅能查看韦家庄的账号使用本站受权限保护的联系人配置。

韦家庄的全局总览和逆变器监测复用集中式光伏的页面和侧栏。升压站当日功率和日电量按北京时间逐小时取末次有效读数，缺报保留断点。收益按椿丰大屏参考电价估算，月、年电量在基数所属周期内按历史展示值加累计表增量，跨期读取新一期电表。设备完好率和告警次数取自光伏一区有效快照。逆变器监测按光伏一区的九个子阵展示快照，工具栏可查看两个采集通道的原始点位。

使用 Node 16 运行 `node tests/overview.mjs` 校验项目权限范围、来源、零值、缺数和跨日显示。`npm run build:prod` 构建正式大屏。`npm run build:overview` 构建三页入口，须部署在提供同源登录和数据接口的站点。现场航拍图使用维护方提供的 `src/assets/private/weijiazhuang.jpg`。

维护已有站点时，先保存线上原始大屏目录。运行 `python3 scripts/compose-screen-release.py 原始大屏目录 dist 新目录`，三个目标页、原集中式光伏总览和带智能监控的分布式光伏总览使用同一构建，原场站继续读取原接口，其余路由继续加载原有资源。后续重复发布仍以留存的原始 Vue CLI 入口作为第一个参数。

### 智能监控

分布式光伏总览使用维护方提供的 `src/static/ezuikit.js`。发布前运行 `node tests/cameraPreview.mjs` 并核对候选包包含播放器。点击一次“智能监控”即可预览，关闭窗口后可点“导出监控日志”。同一标签页保存最近 120 条事件，包括 UTC 时间、播放批次、SDK 原始错误码和停止、销毁结果。
