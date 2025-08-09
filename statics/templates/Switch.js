export default {
  props: {
    modelValue: {
      type: String,
    },
  },
  components: [
  ],
  data() {
    return {
    }
  },
  computed: {
  },
  methods: {
    handleChange(val) {
      console.log('Switch handleChange:', val)
      if (val === 'x') {
        this.$emit('update:modelValue', val)
        return
      }
      this.$emit('update:modelValue', '')
    },
  },
}
