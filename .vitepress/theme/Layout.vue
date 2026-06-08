<template>
  <DefaultTheme.Layout>
    <template #doc-before>
      <Breadcrumb />
      <TagsBar />
      <EditButton />
    </template>
    <template #doc-footer-before>
      <RelatedLinks />
    </template>
  </DefaultTheme.Layout>
</template>

<script setup>
import DefaultTheme from 'vitepress/theme'
import EditButton from './EditButton.vue'
import RelatedLinks from './RelatedLinks.vue'
import TagsBar from './TagsBar.vue'
import Breadcrumb from './Breadcrumb.vue'
</script>
