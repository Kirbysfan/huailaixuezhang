# 淮来学长 · PMIS 建表清单

入口参考：[自定义表单](https://www.wiidu.com.cn/zx/customForm/customFormIndex1.html)  
操作规范见桌面：`pmis 使用守则/PMIS自定义数据表使用守则.md`

---

## 不可动范围

**只允许新建淮来学长相关表。禁止修改 / 删除 PMIS 里其它任何表或配置。**

1. 已有业务表（如 `test_table_learn_subjects` 等）一律不动  
2. 后台其它模块、已有自定义表单不动  
3. 服务端 JSP / 中间件不动  

---

## 已创建

| 内部表名 | 表备注 | 用途 | forminfo Id | 状态 |
|----------|--------|------|-------------|------|
| `test_table_hlxz_parent` | 淮来学长家长账号 | 家长登录注册 | 520 | ✅ |
| `test_table_hlxz_referral` | 淮来学长推荐关系 | 推荐绑定与积分 | 521 | ✅ |
| `test_table_hlxz_stamp` | 淮来学长盖章记录 | 虚拟/实体盖章 | 524 | ✅ |
| `test_table_hlxz_child` | 淮来学长孩子档案 | 家长绑定孩子 | 525 | ✅ |
| `test_table_hlxz_teacher` | 淮来学长教师账号 | 学校分配教师 | 526 | ✅ |
| `test_table_hlxz_goal` | 淮来学长激励目标 | 激励商城目标 | 527 | ✅ |
| `test_table_hlxz_order` | 淮来学长订单 | 会员/商品订单 | 528 | ✅ |
| `test_table_hlxz_message` | 淮来学长消息 | 站内消息 | 529 | ✅ |
| `test_table_hlxz_prefs` | 淮来学长偏好设置 | 通知/隐私开关 | 533 | ✅ |

系统自带隐藏字段：`Id` / `recId` / `isDel` / `createdTime` / `modifiedTime`（无需手建）。

代码表名常量：`src/constants/tables.ts`

### 盖章表主要字段 `test_table_hlxz_stamp`

owner_id / child_id / child_name / card_no / source(virtual|physical) / stamp_type / know_kind / stack_kind / subject / primary_dim / secondary_dim / code_* / value_* / teacher_* / image_url / note / status / created_at

### 孩子表主要字段 `test_table_hlxz_child`

parent_id / name / avatar_text / student_no / school / class_name / class_code / card_no / tag / is_current / created_at

---

## ZZE 算法表（2026-11-21 已建）

> 只新建，不动其它表。字段类型随 `saveInfo1.jsp` 每次写入时一并声明（与现有表同一套写法）。
> 已建索引：record 表 `idx_child_date_c (child_id, record_date, c_code)`、`idx_class_date (class_code, record_date)`；param 表 `idx_scope (scope_type, scope_id)`。
> 建表方式：与现有 hlxz 表一致（MyISAM / utf8，5 个系统字段 + forminfo 登记），用 `CREATE TABLE IF NOT EXISTS` 执行，未触碰其它表。
> 联调验证：两表各写入 1 条测试记录（Id=1，备注“联调测试”），已软删除（isDel=1）。

| 内部表名 | 表备注 | 用途 | 状态 |
|----------|--------|------|------|
| `test_table_hlxz_zze_record` | 淮来学长ZZE原始记录 | 七段式盖章原始记录，只追加 | ✅ forminfo 568 |
| `test_table_hlxz_zze_param` | 淮来学长ZZE参数 | α/k1/k2 参数版本 | ✅ forminfo 569 |
| `test_table_hlxz_zze_summary` | 淮来学长ZZE预计算 | 预留，当前不写入 | 可暂缓 |

### ZZE 原始记录 `test_table_hlxz_zze_record`

| 字段 | 类型 | 说明 |
|------|------|------|
| student_id | varchar(40) | 一段：学生 ID，如 320803-XS-000122 |
| child_id | int | 孩子档案 Id |
| class_code | varchar(40) | 班级码（班级统计用） |
| record_date | varchar(10) | 二段：记录日期 YYYY-MM-DD |
| record_time | varchar(40) | 完整时间戳 |
| region_code / province / city / district | varchar | 三段：区划码与省市区 |
| school / grade / class_name / student_name | varchar | 四段：学校-年级-班级-学生 |
| side | varchar(10) | school 学校端 / family 家庭端 |
| stamp_class | varchar(2) | Z 知 / X 行 / D 对 |
| stamp_type | varchar(6) | 五段章型：Z Zd2 Zd3 Zyd Zgj X Xd2 Xd3 D Dd2 Dd3 |
| code_i / code_j / code_k / code_l | int | 五段四角编码（行/对章恒 0） |
| c_code | varchar(40) | 复合编码 C，如 知章_Zd2_3_2_5_0 |
| m_class / n_class | int | 行章分类 M / 对章分类 N，当前 0 |
| init_value / record_count | int | 六段初值=1 / 七段次数=1 |
| is_promotion | int | 1=进阶行章（不纳入统计） |
| ref_record_id | int | 改进章所叠的引导章 Id |
| scene | varchar(20) | 行章 / 对章授予场景（如 class_honor、term_end，见 `src/algorithm/zze/scenes.ts`）；2026-11-22 由 saveInfo1 自动加列 |
| scene_ref | varchar(12) | 场景关联观测点 i-j-k（连续 21/90 天、改进闭环用） |
| source / method_id | varchar / int | virtual 或 physical；盖法序号 1–11 |
| operator_id / operator_role | varchar | 操作人 |
| image_url / note | varchar | 采集图片 / 备注 |
| data_tier / shard_key | varchar | 冷热标记（hot）/ 分片键（区划码-年份），预留 |

### ZZE 参数 `test_table_hlxz_zze_param`

scope_type（school/family）/ scope_id（学校名称或家长 Id）/ version / k1 / k2 / alpha_default / params_json / effective_from / operator_id / operator_name

### 教师表主要字段 `test_table_hlxz_teacher`

school_id / name / job_no / job_desc / stamp_no / phone / password / created_at

---

## 联调自测路径（本轮）

1. 手机号登录已有家长（如 15663306313）或新注册（自动 90 天试用）  
2. 我的 → 我的孩子 → 添加孩子（填记录卡编号）→ 长按设为当前  
3. 虚拟盖章 → 确认盖章（写入 stamp 表）  
4. 采集页 → 快门/相册 → 可改字段 → 确认上传（physical）  
5. 首页应看到最近记录与当量统计  
6. 商城 → 模拟开通会员 / 积分抵年费；我的推荐看真实列表  
7. 教师演示入口登录后 → 我的 → 教师管理 → 添加教师（印章编号唯一）  
