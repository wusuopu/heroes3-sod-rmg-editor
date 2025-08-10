export default {
  props: {
    isDirty: {
      type: Boolean,
    },
  },
  emits: ['update', 'save'],
  components: [
    'IconQuestionFilled',
    'IconDownload',
  ],
  data() {
    return {
      version: Number(window.CURRENT_VERSION || 0),
      upgrade: {},
      sizeOptions: [
        {value: 1, label: '36x36 （S）单层地图'},
        {value: 2, label: '36x36 （S）双层地图'},
        {value: 4, label: '72x72 （M）单层地图'},
        {value: 8, label: '72x72 （M）双层地图'},
        {value: 9, label: '108x108 （L）单层地图'},
        {value: 18, label: '108x108 （L）双层地图'},
        {value: 16, label: '144x144 （XL）单层地图'},
        {value: 32, label: '144x144 （XL）双层地图'},
      ],
      tpl: {},
      form: {
        editable: false,
        data: {},
      },
      dialog: {
        showHelp: false,
        showUpgrade: false,
      },
    }
  },
  computed: {
  },
  methods: {
    async checkUpgrade () {
      const res = await axios.get('https://api.github.com/repos/wusuopu/heroes3-sod-rmg-editor/releases/latest')
      let data = res.data
      let newVersion = Number(data.tag_name)
      if (!newVersion) { newVersion = 0 }
      if (newVersion > Number(this.version)) {
        this.upgrade = {newVersion, url: data.zipball_url, body: data.body}
        this.dialog.showUpgrade = true
      }
    },
    initMapTemplate (tpl) {
      if (tpl && tpl.data) {
        this.tpl = {
          ...tpl,
          data: {
            isMultiple: tpl.data.isMultiple,
            Map: { ...tpl.data.Map },
          },
        }
      } else {
        this.tpl = tpl
      }
      this.form = {
        editable: false,
        data: { ..._.get(this.tpl, 'data.Map') },
      }
    },
    handleUpdate() {
      // 表单验证
      if (!this.form.data.Name.trim()) {
        this.$message.error('地图名称不能为空')
        return
      }
      if (!this.form.data['Minimum Size']) {
        this.$message.error('最小尺寸不能为空')
        return
      }
      if (!this.form.data['Maximum Size']) {
        this.$message.error('最大尺寸不能为空')
        return
      }
      if (this.form.data['Maximum Size'] < this.form.data['Minimum Size']) {
        this.$message.error('最大尺寸不能小于最小尺寸')
        return
      }

      this.$emit('update', this.form.data)
      this.tpl.data.Map = {...this.form.data}
      this.form.editable = false
    },
    handleCancel() {
      this.form = {
        editable: false,
        data: { ..._.get(this.tpl, 'data.Map') },
      }
    },
    handleSave() {
      this.$emit('save')
    },
  },
  async mounted() {
    if (!window._DEBUG) { await this.checkUpgrade() }
  }
}
