<template>
  <span class="calendar-session-label">
    <span class="calendar-session-label__start">{{ startTime }}</span>
    <span class="calendar-session-label__range">{{ timeRange }}</span>
    <span class="calendar-session-label__name">{{ name }}</span>
    <span v-if="status" class="calendar-session-label__status">{{ status }}</span>
  </span>
</template>

<script setup lang="ts">
defineProps<{ startTime: string; timeRange: string; name: string; status?: string }>()
</script>

<style scoped>
/* The parent is a size container with an explicitly allocated time-grid box.
   Only complete text rows are shown; neither the label nor its parent grows. */
.calendar-session-label {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  align-content: center;
  align-items: center;
  column-gap: 3px;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
  color: inherit;
  font-size: 10px;
  line-height: 10px;
}
.calendar-session-label__start { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-weight: 700; }
.calendar-session-label__range,
.calendar-session-label__status { display: none; }
.calendar-session-label__name {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-weight: 600;
}
@container calendar-session (max-width: 68px) and (max-height: 27px) {
  .calendar-session-label { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); }
}
@container calendar-session (min-height: 28px) {
  .calendar-session-label {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: 12px 12px;
    align-content: start;
    padding-block: 1px;
    font-size: 11px;
    line-height: 12px;
  }
  .calendar-session-label__start { display: none; }
  .calendar-session-label__range { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
}
@container calendar-session (min-height: 38px) {
  .calendar-session-label { grid-template-rows: 12px 24px; }
  .calendar-session-label__name {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    white-space: normal;
    overflow-wrap: anywhere;
  }
}
@container calendar-session (min-height: 52px) {
  .calendar-session-label { grid-template-rows: 12px 24px 12px; }
  .calendar-session-label__status { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 10px; }
}
</style>
