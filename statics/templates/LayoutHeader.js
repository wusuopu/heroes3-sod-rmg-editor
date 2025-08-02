export default {
  components: [
    'IconQuestionFilled',
    'IconDownload',
  ],
  data() {
    return {
      version: window.CURRENT_VERSION || '',
      upgrade: {},
    }
  },
  computed: {
  },
  methods: {
    async check_upgrade () {
      const res = await axios.get('https://api.github.com/repos/wusuopu/heroes3-sod-rmg-editor/releases/latest')
      let data = res.data
      let newVersion = Number(data.tag_name)
      if (!newVersion) { newVersion = 0 }
      if (newVersion > Number(this.version)) {
        this.upgrade = {newVersion, url: data.zipball_url}
      }
    }
  },
  async mounted() {
  }
}
