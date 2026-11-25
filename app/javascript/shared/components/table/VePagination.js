// Sustituto local de <VePagination> de vue-easytable 2.5: mismo HTML y clases
// (ve-pagination-*, y el selector ve-dropdown/ve-select de tamaño de página)
// y mismos eventos: on-page-number-change, on-page-size-change.
import { h, ref, computed, watch, onBeforeUnmount } from 'vue';

const cls = name => `ve-pagination-${name}`;
const icon = name =>
  h('i', { class: ['ve-icon', `iconfont-vet icon-vet-${name}`] });

// Textos de vue-easytable en inglés (los que se veían antes).
const T = {
  goto: 'Go to',
  page: '',
  itemsPerPage: ' / page',
  total: total => `Total ${total}`,
  prev5: 'Previous 5 Pages',
  next5: 'Next 5 Pages',
};
const NBSP = ' ';

// Posición del desplegable respecto al disparador (layer-adjustment.js).
const placeLayer = (layer, target, distance) => {
  if (!layer || !target) return;
  const box = target.getBoundingClientRect();
  const doc = document.documentElement;
  const offset = {
    left: box.left,
    top: box.top,
    right: doc.clientWidth - box.width - box.left,
    bottom: doc.clientHeight - box.height - box.top,
  };
  const { height, width } = layer.getBoundingClientRect();
  layer.style.top =
    offset.bottom < height
      ? `${offset.top - height - distance}px`
      : `${offset.top + target.clientHeight + distance}px`;
  let left = offset.left;
  if (offset.right <= width && left >= width) {
    left = left - width + target.clientWidth;
  }
  layer.style.left = `${left}px`;
};

const PageSizeSelect = {
  name: 'VePaginationSizer',
  compatConfig: { MODE: 3 },
  props: {
    options: { type: Array, required: true },
  },
  emits: ['select'],
  setup(props, { emit }) {
    const root = ref(null);
    const visible = ref(false);
    let hideTimer = null;

    const reposition = () => {
      const el = root.value;
      if (!el) return;
      placeLayer(
        el.querySelector('.ve-dropdown-items'),
        el.querySelector('.ve-dropdown-dt'),
        12
      );
    };
    const onOutside = event => {
      // eslint-disable-next-line no-use-before-define
      if (root.value && !root.value.contains(event.target)) hide();
    };
    const hide = () => {
      document.removeEventListener('click', onOutside, true);
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        visible.value = false;
      }, 150);
    };
    const show = () => {
      clearTimeout(hideTimer);
      visible.value = true;
      requestAnimationFrame(reposition);
      document.addEventListener('click', onOutside, true);
    };
    const toggle = () => (visible.value ? hide() : show());
    const select = option => {
      hide();
      emit('select', option.value);
    };

    window.addEventListener('resize', reposition);
    document.addEventListener('scroll', reposition);
    onBeforeUnmount(() => {
      window.removeEventListener('resize', reposition);
      document.removeEventListener('scroll', reposition);
      document.removeEventListener('click', onOutside, true);
      clearTimeout(hideTimer);
    });

    const selected = computed(() => props.options.find(o => o.selected));
    return { root, visible, toggle, select, selected, reposition };
  },
  mounted() {
    this.reposition();
  },
  render() {
    const width = 90;
    return h(
      'dl',
      { ref: 'root', class: ['ve-dropdown', 've-select', cls('select')] },
      [
        h('dt', { class: 've-dropdown-dt' }, [
          h(
            'a',
            {
              class: 've-dropdown-dt-selected',
              style: { width: `${width}px` },
              onClick: this.toggle,
            },
            [
              h('span', [
                h(
                  'span',
                  { class: 've-select-selected-span' },
                  this.selected ? this.selected.label : ''
                ),
                h('i', {
                  class: [
                    've-icon',
                    'iconfont-vet icon-vet-bottom-arrow',
                    've-select-toggle-icon',
                  ],
                }),
              ]),
            ]
          ),
        ]),
        h(
          'dd',
          {
            class: {
              've-dropdown-dd': true,
              've-dropdown-dd-show': this.visible,
            },
          },
          [
            h(
              'ul',
              {
                class: 've-dropdown-items',
                style: { 'min-width': `${width}px` },
              },
              [
                h('div', [
                  h(
                    'div',
                    {
                      class: 've-dropdown-items-warpper',
                      style: { 'max-height': '1000px' },
                    },
                    this.options.map((option, index) =>
                      h(
                        'li',
                        {
                          key: index,
                          class: [
                            've-dropdown-items-li',
                            option.selected ? 'active' : '',
                          ],
                          onClick: () => this.select(option),
                        },
                        [
                          h(
                            'a',
                            {
                              class: [
                                've-dropdown-items-li-a',
                                've-dropdown-items-li-a-left',
                              ],
                              // eslint-disable-next-line no-script-url
                              href: 'javascript:void(0);',
                            },
                            option.label
                          ),
                        ]
                      )
                    )
                  ),
                ]),
              ]
            ),
          ]
        ),
      ]
    );
  },
};

export default {
  name: 'VePagination',
  compatConfig: { MODE: 3 },
  props: {
    layout: {
      type: Array,
      default: () => ['total', 'prev', 'pager', 'next', 'sizer', 'jumper'],
    },
    total: { type: Number, required: true },
    pageIndex: { type: Number, default: 1 },
    pagingCount: { type: Number, default: 5 },
    pageSize: { type: Number, default: 10 },
    pageSizeOption: { type: Array, default: () => [10, 20, 30] },
  },
  emits: ['on-page-number-change', 'on-page-size-change'],
  setup(props, { emit }) {
    const newPageIndex = ref(
      props.pageIndex > 0 ? parseInt(props.pageIndex, 10) : 1
    );
    const newPageSize = ref(props.pageSize);
    watch(
      () => props.pageIndex,
      v => {
        newPageIndex.value = v;
      }
    );
    watch(
      () => props.pageSize,
      v => {
        newPageSize.value = v;
      }
    );

    const pageCount = computed(() =>
      Math.ceil(props.total / newPageSize.value)
    );
    const sizeOptions = computed(() =>
      props.pageSizeOption.map(value => ({
        value,
        label: `${value}${T.itemsPerPage}`,
        selected: newPageSize.value === value,
      }))
    );

    const jump = index => {
      newPageIndex.value = index;
      emit('on-page-number-change', newPageIndex.value);
    };
    const prev = () => newPageIndex.value > 1 && jump(newPageIndex.value - 1);
    const next = () =>
      newPageIndex.value < pageCount.value && jump(newPageIndex.value + 1);
    const validNum = value => {
      const n = parseInt(value, 10);
      if (Number.isNaN(n) || n < 1) return 1;
      return n > pageCount.value ? pageCount.value : n;
    };
    const changeSize = size => {
      newPageSize.value = size;
      newPageIndex.value = 1;
      emit('on-page-size-change', size);
    };

    // Números visibles (pager.jsx).
    const pagerNumbers = computed(() => {
      const count = props.pagingCount;
      const total = pageCount.value;
      const index = newPageIndex.value;
      const offset = Math.floor((count + 2) / 2) - 1;
      const jumpPrev = total > count + 2 && index > count;
      const jumpNext = total > count + 2 && index <= total - count;
      const list = [];
      if (jumpPrev && !jumpNext)
        for (let i = total - count; i < total; i += 1) list.push(i);
      else if (!jumpPrev && jumpNext)
        for (let i = 2; i < count + 2; i += 1) list.push(i);
      else if (jumpPrev && jumpNext)
        for (let i = index - offset; i <= index + offset; i += 1) list.push(i);
      else for (let i = 2; i < total; i += 1) list.push(i);
      return { list, jumpPrev, jumpNext };
    });

    return {
      newPageIndex,
      pageCount,
      sizeOptions,
      jump,
      prev,
      next,
      validNum,
      changeSize,
      pagerNumbers,
    };
  },
  render() {
    const { newPageIndex: index, pageCount, pagerNumbers } = this;
    const li = (classes, onClick, content, extra = {}) =>
      h('li', { class: classes, onClick, ...extra }, [h('a', content)]);

    const parts = {
      total: () => h('span', { class: cls('total') }, T.total(this.total)),
      prev: () =>
        li(
          [index === 1 ? cls('disabled') : '', cls('li'), cls('prev')],
          this.prev,
          [icon('left-arrow')]
        ),
      pager: () =>
        h('span', { class: cls('pager') }, [
          li(
            [index === 1 ? cls('li-active') : '', cls('li')],
            () => this.jump(1),
            '1'
          ),
          pagerNumbers.jumpPrev
            ? li(
                [index === 1 ? 'disabled' : '', cls('li'), cls('jump-prev')],
                () => this.jump(index - this.pagingCount),
                [icon('double-left-arrow')],
                { title: T.prev5 }
              )
            : null,
          ...pagerNumbers.list.map(n =>
            li(
              [n === index ? cls('li-active') : '', cls('li')],
              () => this.jump(n),
              String(n),
              { key: n }
            )
          ),
          pagerNumbers.jumpNext
            ? li(
                [cls('li'), cls('jump-next')],
                () => this.jump(index + this.pagingCount),
                [icon('double-right-arrow')],
                {
                  title: T.next5,
                }
              )
            : null,
          pageCount > 1
            ? li(
                [index === pageCount ? cls('li-active') : '', cls('li')],
                () => this.jump(pageCount),
                String(pageCount)
              )
            : null,
        ]),
      next: () =>
        li(
          [index === pageCount ? cls('disabled') : '', cls('li'), cls('next')],
          this.next,
          [icon('right-arrow')]
        ),
      sizer: () =>
        h(PageSizeSelect, {
          options: this.sizeOptions,
          onSelect: this.changeSize,
        }),
      jumper: () =>
        h('span', { class: cls('goto') }, [
          `${NBSP}${T.goto}${NBSP}`,
          h('input', {
            class: cls('goto-input'),
            value: index,
            type: 'input',
            onKeyup: event => {
              if (event.keyCode === 13)
                this.jump(this.validNum(event.target.value));
            },
          }),
          `${NBSP}${T.page}${NBSP}`,
        ]),
    };

    return h(
      'ul',
      { class: 've-pagination' },
      this.layout.map(name => parts[name] && parts[name]())
    );
  },
};
