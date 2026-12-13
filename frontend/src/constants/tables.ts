/** PMIS 自定义表名（与建表页一致，勿改已有其它表） */
export const TABLES = {
  parent: 'test_table_hlxz_parent',
  referral: 'test_table_hlxz_referral',
  stamp: 'test_table_hlxz_stamp',
  child: 'test_table_hlxz_child',
  teacher: 'test_table_hlxz_teacher',
  goal: 'test_table_hlxz_goal',
  order: 'test_table_hlxz_order',
  message: 'test_table_hlxz_message',
  prefs: 'test_table_hlxz_prefs',
  /** ZZE 七段式原始盖章记录（只追加，不覆盖，不合并） */
  zzeRecord: 'test_table_hlxz_zze_record',
  /** ZZE 参数版本（α / k1 / k2，学校端与家庭端分别存储） */
  zzeParam: 'test_table_hlxz_zze_param',
  /** ZZE 预计算汇总（预留：3 年后数据量上来再开启，当前不写入） */
  zzeSummary: 'test_table_hlxz_zze_summary',
} as const
