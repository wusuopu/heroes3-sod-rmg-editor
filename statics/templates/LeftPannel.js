export default {
  props: {
    onOpen: {
      type: Function,
    },
  },
  emits: ['create'],
  components: [
    'IconDArrowLeft',
    'IconDArrowRight',
    'IconEdit',
    'IconRefreshRight',
    'IconEditPen',
  ],
  data() {
    return {
      visible: true,
      dialogForm: {
        visible: false,
        value: '',
      },
      dialogCreate: {
        visible: false,
        value: '',
      },
      cwd: '',
      files: [],
      currentTemplate: '',
    }
  },
  computed: {
  },
  methods: {
    async refresh() {
      const resp = await axios({ url:'/api/v1/rmg' })
      this.cwd = resp.data.cwd
      this.files = resp.data.files
    },
    openDialogForm() {
      this.dialogForm.visible = true
      this.dialogForm.value = this.cwd
    },
    async changePwd() {
      if (!this.dialogForm.value.trim()) {
        this.$message.error('目录不能为空');
        return
      }

      try {
        await axios({
          url: '/api/v1/cwd',
          method: 'PUT',
          data: {
            cwd: this.dialogForm.value,
          },
        })
      } catch (error) {
        this.$message.error(_.get(error, 'response.data.errors', '切换失败'))
        return
      }

      this.dialogForm.visible = false
      this.currentTemplate = ''
      await this.refresh()
    },
    async openTemplate(f) {
      if (this.currentTemplate !== f) {
        if (await this.onOpen(this.cwd, f)) {
          this.currentTemplate = f
          this.visible = false
        }
      }
    },
    openDialogCreate() {
      this.dialogCreate.visible = true
      this.dialogCreate.value = ''
    },
    createTemplate() {
      let name = this.dialogCreate.value.trim()
      if (!name) {
        this.$message.error('模板名不能为空！')
        return
      }

      for (const f of this.files) {
        if (f.toLowerCase() === name.toLowerCase()) {
          // 文件名不区分大小写
          this.$message.error(`模板${name}已存在！`)
          return
        }
      }

      this.files.push(name)
      this.currentTemplate = name
      this.dialogCreate.visible = false

      this.$emit('create', this.cwd, name)
      this.visible = false
    },
    handleKeydown1(ev) {
      if (ev.key === 'Enter') {
        this.changePwd()
        ev.preventDefault()
      }
    },
    handleKeydown2(ev) {
      if (ev.key === 'Enter') {
        this.createTemplate()
        ev.preventDefault()
      }
    },
  },
  async mounted() {
    await this.refresh()
  },
}
