import DefaultTheme from 'vitepress/theme'
import Layout from './Layout.vue'
import CreateForm from './CreateForm.vue'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('CreateForm', CreateForm)
  }
}
