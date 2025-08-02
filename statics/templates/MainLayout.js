export default {
  name: 'MainLayout',
  components: [
    'LayoutHeader',
    'LeftPannel',
    'RightPannel',
  ],
  data() {
    return {
      rmg: {
        cwd: '',
        name: '',
      },
    }
  },
  computed: {
  },
  methods: {
    async openTemplate(cwd, name) {
      this.rmg.cwd = cwd
      this.rmg.name = name
      return true
    },
  },
}
