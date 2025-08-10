export default {
  props: {
    modelValue: {
      type: Object,
      default: () => ({}),
    },
    zones: {
      type: Array,
      default: () => ([]),
    },
  },
  emits: ['submit'],
  components: [
    'Switch',
  ],
  data() {
    return {
      visible: false,
      rules: {
        'Maximum human positions': [
          {required: true, message: '不能为空'},
          {validator: (__, value, cb) => {
            if (value < this.modelValue.Restrictions['Minimum human positions']) {
              cb(new Error('不能小于"最小玩家位置数"'))
            }
            cb()
          }}
        ],
        'Minimum human positions': [
          {required: true, message: '不能为空'},
        ],
        'Maximum total positions': [
          {required: true, message: '不能为空'},
          {validator: (__, value, cb) => {
            if (value < this.modelValue.Restrictions['Minimum total positions']) {
              cb(new Error('不能小于"最小总位置数"'))
            }
            cb()
          }}
        ],
        'Minimum total positions': [
          {required: true, message: '不能为空'},
        ],
      },
    }
  },
  computed: {
    connectionFormTitle() {
      if (this.modelValue.action === 'create') {
        return '添加新的连线'
      }
      return `编辑连接${this.modelValue.Id}`
    }
  },
  methods: {
    async handleSubmit() {
      if (!this.modelValue.Zones['Zone 1'] || !this.modelValue.Zones['Zone 2']) {
        this.$message.error('连接的区域不能为空')
        return
      }
      if (this.modelValue.Zones['Zone 1'] === this.modelValue.Zones['Zone 2']) {
        this.$message.error('两个连接的区域不能相同')
        return
      }

      try {
        await this.$refs.form.validate()
      } catch (error) {
        return
      }
      this.$emit('submit')
      this.visible = false
    },
    open() {
      this.$refs.form && this.$refs.form.clearValidate()
      this.visible = true
    },
  },
}
