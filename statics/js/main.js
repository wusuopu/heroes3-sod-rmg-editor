$(async function(){
  let ALL_TEMPLATES = {}
  function LoadComponent(name) {
    let jsContent = ALL_TEMPLATES[name + '.js'];
    let htmlContent = ALL_TEMPLATES[name + '.html'];
    let component = eval('(' + jsContent + ')');
    component.template = htmlContent;
    return component;
  }

  const components = {}
  async function initComponents() {
    if (_.isEmpty(ALL_TEMPLATES)) {
      ALL_TEMPLATES = await $.get('/api/v1/templates')
    }
    let names = _.uniq(_.map(ALL_TEMPLATES, function (__, key) {
      return key.split('.')[0]
    }))
    for (const name of names) {
      components[name] = LoadComponent(name)
    }
  }
  await initComponents();

  _.each(ElementPlusIconsVue, (c, name) => {
    components[`Icon${name}`] = c
  })
  _.each(components, (item) => {
    // 根据名字查找对应的组件
    if (!_.isArray(item.components)) { return }
    item.components = _.reduce(item.components, (ret, name) => {
      ret[name] = components[name];
      return ret;
    }, {})
  });


  var router = new VueRouter.createRouter({
    history: VueRouter.createWebHashHistory(),
    routes: [
      {
        path: '/',
        component: components.MainLayout,
      }
    ],
    route404: {
      path: '/404',
      component: {
        template: '<div>内容不存在</div>'
      }
    },
  });

  window.app = Vue.createApp({});
  app.use(ElementPlus);
  app.use(router);

  app.mount('#app');
});
