export default {
  name: 'MainLayout',
  components: [
    'LayoutHeader',
    'LeftPannel',
    'RightPannel',
    'ConnectionDialog',
    'IconArrowDown',
    'IconArrowUp',
  ],
  data() {
    return {
      rmg: {
        cwd: '',
        name: '',
        data: null,
      },
      isDirty: false,
      visNetwork: {
        instance: null,
        nodes: null,
        edges: null,
      },
      pannel: {
        bottomVisible: true,
        rightVisible: false,
      },
      zoneForm: {
        id: null,
      },
      connectionForm: {
        Id: "",
        Zones: {
          "Zone 1": "",
          "Zone 2": "",
          "Value": "3000",
          "Wide": "",
          "Border Guard": ""
        },
        Restrictions: {
          "Minimum human positions": "1",
          "Maximum human positions": "2",
          "Minimum total positions": "2",
          "Maximum total positions": "3"
        },
        action: "",
      },
    }
  },
  computed: {
    zones() {
      return _.get(this.rmg.data, 'Zones') || []
    },
    connections() {
      return _.get(this.rmg.data, 'Connections') || []
    },
    currentZone() {
      if (!this.zoneForm.id) { return }
      return _.find(this.rmg.data.Zones, {Id: this.zoneForm.id})
    },
  },
  methods: {
    async openTemplate(cwd, name) {
      if (this.isDirty) {
        try {
          await this.$confirm('当前文件未保存，是否要放弃修改？', {
            cancelButtonText: '取消',
            confirmButtonText: '确定',
          })
        } catch (error) {
          return false
        }
      }

      try {
        const res = await axios({
          url: '/api/v1/rmg/open',
          method: 'POST',
          data: {
            cwd, name
          },
        })

        this.isDirty = false

        this.rmg.cwd = cwd
        this.rmg.name = name
        this.rmg.data = res.data.data
        _.each(this.rmg.data.Connections, (item, index) => {
          item.Id = `edge-${index}`
        })

        this.$refs.header.initMapTemplate(this.rmg)
        this.updateNetwork()
        return true
      } catch (error) {
        this.$message.error(_.get(error, 'response.data.errors', '打开模板失败'))
        console.log(error)
        this.$refs.header.initMapTemplate({})
        return false
      }
    },
    handleUpdateMapMeta(map) {
      if (this.rmg.data) {
        this.rmg.data.Map = {...map}
        this.isDirty = true
      }
    },
    updateNetwork() {
      if (_.isEmpty(this.rmg.data)) {
        return
      }
      const maxSize = _.max(_.map(this.rmg.data.Zones, (zone) => Number(zone.Type['Base Size']))) || 100
      const minSize = _.min(_.map(this.rmg.data.Zones, (zone) => Number(zone.Type['Base Size']))) || 100
      const nodes = _.map(this.rmg.data.Zones, (zone) => {
        const baseSize = Number(zone.Type['Base Size'])
        let size = 25
        if (maxSize !== minSize) {
          size = 10 + ((baseSize - minSize) / (maxSize - minSize)) * 25
        }
        let bgColor = '#D2E5FF'
        if (zone.Type['human start']) {
          bgColor = '#ffc0cb'   // 人类玩家区域 粉色
        } else if (zone.Type['computer start']) {
          bgColor = '#800080'   // 电脑玩家区域 紫色
        }
        return {
          id: Number(zone.Id),
          label: `区域 ${zone.Id}`,
          shape: 'square',
          size,
          color: {
            background: bgColor,
            highlight: { background: bgColor, },
            hover: { background: bgColor, },
          },
          // physics: false,
        }
      })
      const edges = _.map(this.rmg.data.Connections, (connection, index) => {
        return {id: connection.Id, from: connection.Zones['Zone 1'], to: connection.Zones['Zone 2'], physics: false}
      })
      console.log('clear nodes')
      this.visNetwork.nodes.clear()
      this.visNetwork.nodes.add(nodes)

      console.log('clear edges')
      this.visNetwork.edges.clear()
      this.visNetwork.edges.add(edges)

      setTimeout(() => {
        this.visNetwork.instance.stopSimulation()
        this.visNetwork.instance.fit()
      }, 1000)
    },

    handleNetworkSelectNode(ev) {
      console.log('selectNode:', ev)
      const zone = _.find(this.rmg.data.Zones, {Id: ev.nodes[0].toString() })
      if (zone) { this.openZonePanel(zone) }
    },
    handleNetworkSelectEdge(ev) {
      console.log('selectEdge:', ev)
    },
    handleDeleteZone(id) {
      console.log('handleDeleteZone:', id)
      this.rmg.data.Zones = _.filter(this.rmg.data.Zones, (item) => {
        return item.Id !== id
      })
      this.visNetwork.nodes.remove(Number(id))

      this.rmg.data.Connections = _.filter(this.rmg.data.Connections, (item) => {
        if (item.Zones['Zone 1'] === id || item.Zones['Zone 2'] === id) {
          this.visNetwork.edges.remove(item.Id)
        }
        return item.Zones['Zone 1'] !== id && item.Zones['Zone 2'] !== id
      })
    },
    handleDeleteConnection(id) {
      console.log('handleDeleteConnection:', id)
      this.rmg.data.Connections = _.filter(this.rmg.data.Connections, (item) => {
        return item.Id !== id
      })
      this.visNetwork.edges.remove(id)
    },
    openZonePanel(zone) {
      this.pannel.rightVisible = true
      this.zoneForm.id = zone.Id
    },

    // 编辑 Connections
    generateConnectionId() {
      while (true) {
        let id = _.random(100, 999)
        if (!_.find(this.rmg.data.Connections, {Id: `new-${id}`})) {
          return id
        }
      }
    },
    openConnectionForm(connection) {
      this.connectionForm = {
        ..._.cloneDeep(connection),
        action: 'edit',
      }

      this.$refs.connectionDialog.open()
    },
    openNewConnectionDialog() {
      this.connectionForm = {
        Id: '',
        Zones: {
          "Zone 1": "",
          "Zone 2": "",
          "Value": "3000",
          "Wide": "",
          "Border Guard": ""
        },
        Restrictions: {
          "Minimum human positions": "1",
          "Maximum human positions": "2",
          "Minimum total positions": "2",
          "Maximum total positions": "3"
        },
        action: 'create',
      }

      this.$refs.connectionDialog.open()
    },
    handleSaveConnection() {
      if (this.connectionForm.action === 'create') {
        // 添加新连线
        const item = {
          Id: `new-${this.generateConnectionId()}`,
          Zones: {...this.connectionForm.Zones},
          Restrictions: {...this.connectionForm.Restrictions},
        }
        this.rmg.data.Connections.push(item)
        this.visNetwork.edges.add({id: item.Id, from: item.Zones['Zone 1'], to: item.Zones['Zone 2'], physics: false})
      } else {
        const item = _.find(this.rmg.data.Connections, {Id: this.connectionForm.Id})
        if (item) {
          item.Zones = this.connectionForm.Zones
          item.Restrictions = this.connectionForm.Restrictions
        }
      }

      this.isDirty = true
    },
  },
  mounted() {
    window.visNodes = this.visNetwork.nodes = new vis.DataSet()
    window.visEdges = this.visNetwork.edges = new vis.DataSet()
    window.visNetwork = this.visNetwork.instance = new vis.Network(
      document.querySelector('#network'),
      { nodes: this.visNetwork.nodes, edges: this.visNetwork.edges, },
      {}
    )
    this.visNetwork.instance.on('selectNode', this.handleNetworkSelectNode)
    // this.visNetwork.instance.on('selectEdge', this.handleNetworkSelectEdge)
  }
}
