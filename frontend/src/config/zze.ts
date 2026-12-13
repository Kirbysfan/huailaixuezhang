/**
 * ZZE 算法运行配置
 */
export const ZZE_CONFIG = {
  /**
   * 默认区域（七段式第三段）。孩子档案暂无区域字段时使用。
   * 区划码取自民政部行政区划代码：320803 = 江苏省淮安市淮安区
   */
  defaultRegion: {
    regionCode: '320803',
    province: '江苏省',
    city: '淮安市',
    district: '淮安区',
  },
  /** 首页等统计默认看哪一端：学校端（家庭端单独统计，可切换） */
  defaultSide: 'school' as 'school' | 'family',
  /**
   * 预计算汇总开关（《算法架构》第六部分）。
   * MVP 阶段关闭：一律实时汇总；3 年后数据量上来再开启夜间预计算 + 冷热分离。
   */
  precomputeEnabled: false,
  /** 只查询和运算最近 N 年 */
  maxQueryYears: 3,
}

export default ZZE_CONFIG
