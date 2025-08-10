export default {
  props: {
    modelValue: {
      type: Object,
      default: () => ({}),
    },
  },
  emits: ['submit'],
  components: [
    'Switch',
  ],
  data() {
    return {
      visible: false,
      zoneTypeEnums: {
        'human start': '玩家起始区域',
        'computer start': '电脑起始区域',
        'Treasure': '财宝区',
        'Junction': '交叉口',
      },
      townTypeEnums: {
        Castle: '城堡',
        Rampart: '壁垒',
        Tower: '塔楼',
        Inferno: '地狱',
        Necropolis: '墓园',
        Dungeon: '地下城',
        Stronghold: '据点',
        Fortress: '要塞',
        Elemental: '元素城',
      },
      mineTypeEnums: {    // 矿山类型
        Wood: '木材',
        Mercury: '水银',
        Ore: '矿石',
        Sulfur: '硫磺',
        Crystal: '水晶',
        Gems: '宝石',
        Gold: '金矿',
      },
      terrainTypeEnums: { // 地形类型
        Dirt: '泥地',
        Sand: '沙漠',
        Grass: '草地',
        Snow: '雪地',
        Swamp: '沼泽地',
        Rough: '戈壁',
        Cave: '地下洞穴',
        Lava: '熔岩',
      },
      monsterTypeEnums: { // 怪物类型
        Neutral: '中立',
        Castle: '城堡',
        Rampart: '壁垒',
        Tower: '塔楼',
        Inferno: '地狱',
        Necropolis: '墓园',
        Dungeon: '地下城',
        Stronghold: '据点',
        Fortress: '要塞',
        Forge: '元素城',
      },
      monsterStrengthEnums: { //怪物强度
        none: '无',
        weak: '弱',
        avg: '中等',
        strong: '强',
      },
      rules: {
        'Restrictions.Maximum human positions': [
          {required: true, message: '不能为空'},
          {validator: (__, value, cb) => {
            if (value < this.modelValue.Restrictions['Minimum human positions']) {
              cb(new Error('不能小于"最小玩家位置数"'))
            }
            cb()
          }}
        ],
        'Restrictions.Minimum human positions': [
          {required: true, message: '不能为空'},
        ],
        'Restrictions.Maximum total positions': [
          {required: true, message: '不能为空'},
          {validator: (__, value, cb) => {
            if (value < this.modelValue.Restrictions['Minimum total positions']) {
              cb(new Error('不能小于"最小总位置数"'))
            }
            cb()
          }}
        ],
        'Restrictions.Minimum total positions': [
          {required: true, message: '不能为空'},
        ],
      },
    }
  },
  computed: {
    formTitle() {
      if (this.modelValue.action === 'create') {
        return '添加新的区域'
      }
      return `编辑区域${this.modelValue.Id}`
    },
    zoneType() {        // 区域类型
      for (const type in this.zoneTypeEnums) {
        if (this.modelValue.Type[type] === 'x') { return [type] }
      }
      return []
    },
    allowTownTypes() {    // 允许的城镇类型
      const towns = []
      for (const type in this.modelValue['Town types']) {
        if (this.modelValue['Town types'][type] === 'x') {
          towns.push(type)
        }
      }
      return towns
    },
    allowTownTypesError() {
      if ((this.modelValue.Type['human start'] || this.modelValue.Type['computer start'] || this.modelValue.Type['Treasure']) && _.isEmpty(this.allowTownTypes)){
        return '允许城镇类型不能为空'
      }
      return ''
    },
    disablePlayerTownsSection() {
      return !this.modelValue.Type['human start'] && !this.modelValue.Type['computer start']
    },
    disableNeutralTownsSection() {
      // 交叉口不能有城镇
      return !!this.modelValue.Type['Junction']
    },
  },
  methods: {
    handleZoneTypeChange(val) {
      console.log('handleZoneTypeChange:', val)
      for (const type in this.zoneTypeEnums) {
        this.modelValue.Type[type] = ''
      }
      const newVal = val.slice(-1)[0]
      if (newVal) { this.modelValue.Type[newVal] = 'x' }
    },
    handleTownTypesChange(val) {
      console.log('handleTownTypesChange:', val)
      for (const type in this.modelValue['Town types']) {
        if (_.includes(val, type)) {
          this.modelValue['Town types'][type] = 'x'
        } else {
          this.modelValue['Town types'][type] = ''
        }
      }
    },
    handleAllowTerrainChange(type, val) {
      console.log('handleAllowTerrainChange:', type, val)
      this.modelValue['Terrain'][type] = val === 'x' ? 'x' : ''
      if (val === 'x') {
        if (type === 'Match to town') {
          // 与城镇匹配，清空其他设置
          for (const key in this.modelValue['Terrain']) {
            if (key !== 'Match to town') {
              this.modelValue['Terrain'][key] = ''
            }
          }
        } else {
          // 指定地形
          this.modelValue['Terrain']['Match to town'] = ''
        }
      }
    },
    handleAllowMonsterChange(type, val) {
      console.log('handleAllowMonsterChange:', type, val)
      this.modelValue['Monsters'][type] = val === 'x' ? 'x' : ''
      if (val === 'x') {
        if (type === 'Match to town') {
          // 与城镇匹配，清空其他设置
          for (const key in this.modelValue['Monsters']) {
            if (key !== 'Match to town' && key !== 'Strength') {
              this.modelValue['Monsters'][key] = ''
            }
          }
        } else {
          // 指定类型怪物
          this.modelValue['Monsters']['Match to town'] = ''
        }
      }
    },
    async handleSubmit() {
      try {
        await this.$refs.form.validate()
      } catch (error) {
        return
      }
      if (this.allowTownTypesError) { return }

      this.$emit('submit')
      this.visible = false
    },
    open() {
      this.$refs.form && this.$refs.form.clearValidate()
      this.visible = true
    },
  },
}
