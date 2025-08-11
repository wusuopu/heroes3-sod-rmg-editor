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
        bottomExpand: false,
      },
      zoneForm: {
        Id: null,
        Type:{},
        Restrictions:{},
        'Player towns':{},
        'Neutral towns':{},
        'Town types':{},
        'Minimum mines':{},
        'Mine Density':{},
        'Terrain':{},
        'Monsters':{},
        'Treasure':{},
        action: "",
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
      monsterStrengthEnums: { //怪物强度
        none: '无',
        weak: '弱',
        avg: '中等',
        strong: '强',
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
    connectionFilter1() {
      return _.map(
        _.uniq(_.map(this.connections, (c) => c['Zones']['Zone 1'])),
        (v) => ({text: v, value: v})
      )
    },
    connectionFilter2() {
      return _.map(
        _.uniq(_.map(this.connections, (c) => c['Zones']['Zone 2'])),
        (v) => ({text: v, value: v})
      )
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
    async saveTemplate() {
      if (this.rmg.data.Zones.length < 2) {
        this.$msgbox({
          title: '提示',
          message: '模板至少需要两个区域！',
          type: 'error',
        })
        return
      }
      if (_.isEmpty(this.rmg.data.Connections)) {
        this.$msgbox({
          title: '提示',
          message: '模板至少需要一条区域连线！',
          type: 'error',
        })
        return
      }

      let players = []
      _.each(this.rmg.data.Zones, (zone) => {
        if (zone['Type']['human start'] || zone['Type']['computer start']) {
          let owner = Number(zone['Player towns']['Ownership'])
          if (owner) { players.push(owner) }
        }
      })

      if (_.uniq(players).length < 2) {
        this.$msgbox({
          title: '提示',
          message: '模板至少需要设置两个玩家城镇！',
          type: 'error',
        })
        return
      }

      try {
        await axios({
          url: '/api/v1/rmg/save',
          method: 'POST',
          data: {
            cwd: this.rmg.cwd,
            name: this.rmg.name,
            data: this.rmg.data,
          },
        })

        this.$message.success('模板保存成功！')
        this.isDirty = false
      } catch (error) {
        this.$message.error(_.get(error, 'response.data.errors', '保存模板失败'))
        console.log(error)
      }
    },
    async handleCreateTemplate(cwd, name) {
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

      this.isDirty = false

      this.rmg.cwd = cwd
      this.rmg.name = name
      this.rmg.data = {
        // 创建空模板
        "Map": {
          "Name": name,
          "Minimum Size": 4,
          "Maximum Size": 16
        },
        "Zones": [],
        "Connections": []
      }

      this.$refs.header.initMapTemplate(this.rmg)
      this.updateNetwork()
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
          size = 15 + ((baseSize - minSize) / (maxSize - minSize)) * 25
          size = Math.max(Math.min(size, 40), 15)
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
        // 有可能是小数
        let fromId = parseInt(connection.Zones['Zone 1']).toString()
        let toId = parseInt(connection.Zones['Zone 2']).toString()
        return {id: connection.Id, from: fromId, to: toId, physics: false}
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
      }, 2000)
    },

    handleNetworkSelectNode(ev) {
      console.log('selectNode:', ev)
      const zone = _.find(this.rmg.data.Zones, {Id: ev.nodes[0].toString() })
      if (zone) { this.openZonePanel(zone) }
    },
    handleNetworkSelectEdge(ev) {
      console.log('selectEdge:', ev)
    },

    // 编辑 Zones
    formatZoneType(zoneType) {
      if (zoneType['human start']) {
        return '玩家起始区域'
      }
      if (zoneType['computer start']) {
        return '电脑起始区域'
      }
      if (zoneType['Treasure']) {
        return '财宝区'
      }
      if (zoneType['Junction']) {
        return '交叉口'
      }
      return ''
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
      this.isDirty = true
    },
    openZonePanel(zone) {
      this.zoneForm = {
        ..._.cloneDeep(zone),
        action: 'edit',
      }
      this.$refs.zonePannel.open()
    },
    openNewZonePanel() {
      const maxSize = _.max(_.map(this.rmg.data.Zones, (zone) => Number(zone.Type['Base Size']))) || 100
      const minSize = _.min(_.map(this.rmg.data.Zones, (zone) => Number(zone.Type['Base Size']))) || 100

      this.zoneForm = {
        action: 'create',
        "Id": "",
        "Type": {
          "human start": "x",
          "computer start": "",
          "Treasure": "",
          "Junction": "",
          "Base Size": parseInt((maxSize + minSize) / 2).toString(),    // 平均大小
        },
        "Restrictions": {
          "Minimum human positions": "1",
          "Maximum human positions": "2",
          "Minimum total positions": "2",
          "Maximum total positions": "6"
        },
        "Player towns": {
          "Ownership": 1,
          "Minimum towns": "",
          "Minimum castles": "1",
          "Town Density": "",
          "Castle Density": "1"
        },
        "Neutral towns": {
          "Minimum towns": "",
          "Minimum castles": "",
          "Town Density": "6",
          "Castle Density": "6",
          "Towns are of same type": ""
        },
        "Town types": {
          "Castle": "",
          "Rampart": "x",
          "Tower": "",
          "Inferno": "",
          "Necropolis": "",
          "Dungeon": "",
          "Stronghold": "",
          "Fortress": "",
          "Elemental": ""
        },
        "Minimum mines": {
          "Wood": "1",
          "Mercury": "",
          "Ore": "1",
          "Sulfur": "",
          "Crystal": "",
          "Gems": "1",
          "Gold": ""
        },
        "Mine Density": {
          "Wood": "1",
          "Mercury": "",
          "Ore": "1",
          "Sulfur": "",
          "Crystal": "",
          "Gems": "1",
          "Gold": ""
        },
        "Terrain": {
          "Match to town": "x",
          "Dirt": "",
          "Sand": "",
          "Grass": "",
          "Snow": "",
          "Swamp": "",
          "Rough": "",
          "Cave": "",
          "Lava": ""
        },
        "Monsters": {
          "Strength": "weak",
          "Match to town": "",
          "Neutral": "x",
          "Castle": "x",
          "Rampart": "x",
          "Tower": "x",
          "Inferno": "x",
          "Necropolis": "x",
          "Dungeon": "x",
          "Stronghold": "x",
          "Fortress": "x",
          "Forge": "x"
        },
        "Treasure": [
          {
            "Low": "1000",
            "High": "2000",
            "Density": "4"
          },
          {
            "Low": "500",
            "High": "2000",
            "Density": "8"
          },
          {
            "Low": "0",
            "High": "0",
            "Density": "0"
          }
        ]
      }
      this.$refs.zonePannel.open()
    },
    handleSaveZone() {
      if (this.zoneForm.action === 'create') {
        // 添加新区域
        const zone = {
          ...this.zoneForm,
        }
        delete zone.action
        zone.Id = ((_.max(_.map(this.rmg.data.Zones, (item) => Number(item.Id))) || 0) + 1).toString()

        this.rmg.data.Zones.push(zone)

        const baseSize = Number(zone.Type['Base Size'])
        const maxSize = _.max(_.map(this.rmg.data.Zones, (item) => Number(item.Type['Base Size']))) || 100
        const minSize = _.min(_.map(this.rmg.data.Zones, (item) => Number(item.Type['Base Size']))) || 100
        let size = 25
        if (maxSize !== minSize) {
          size = 15 + ((baseSize - minSize) / (maxSize - minSize)) * 25
          size = Math.max(Math.min(size, 40), 15)
        }

        let bgColor = '#D2E5FF'
        if (zone.Type['human start']) {
          bgColor = '#ffc0cb'   // 人类玩家区域 粉色
        } else if (zone.Type['computer start']) {
          bgColor = '#800080'   // 电脑玩家区域 紫色
        }
        this.visNetwork.nodes.add({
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
        })
      } else {
        const item = _.find(this.rmg.data.Zones, {Id: this.zoneForm.Id})
        if (item) {
          for (const key in item) {
            if (key !== 'Id') {
              item[key] = this.zoneForm[key]
            }
          }
        }
      }

      this.isDirty = true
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
    handleDeleteConnection(id) {
      console.log('handleDeleteConnection:', id)
      this.rmg.data.Connections = _.filter(this.rmg.data.Connections, (item) => {
        return item.Id !== id
      })
      this.visNetwork.edges.remove(id)
      this.isDirty = true
    },
    handleConnectionFilter(value, row, column) {
      return _.get(row, column['property']) === value
    },
  },
  mounted() {
    window.visNodes = this.visNetwork.nodes = new vis.DataSet()
    window.visEdges = this.visNetwork.edges = new vis.DataSet()
    window.visNetwork = this.visNetwork.instance = new vis.Network(
      document.querySelector('#network'),
      { nodes: this.visNetwork.nodes, edges: this.visNetwork.edges, },
      {
        interaction: {
          navigationButtons: true,
        },
      }
    )
    this.visNetwork.instance.on('selectNode', this.handleNetworkSelectNode)
    // this.visNetwork.instance.on('selectEdge', this.handleNetworkSelectEdge)
  }
}
