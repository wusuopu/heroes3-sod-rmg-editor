export default {
  props: {
    onOpen: {
      type: Function,
    },
  },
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
  },
  async mounted() {
    await this.refresh()
  },
}
