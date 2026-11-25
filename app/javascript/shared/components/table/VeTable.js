// Sustituto local de <VeTable> de vue-easytable 2.5 (solo funcionaba con
// Vue 2). Genera el mismo HTML y clases (ve-table-*), así que el CSS de
// vue-easytable (assets/vendor) se aplica igual. Cubre lo que usa la app:
// columnas (field, key, title, align, width, fixed, sortBy, renderBodyCell,
// renderHeaderCell), sortOption, eventCustomOption (eventos de fila/celda),
// rowStyleOption, cellStyleOption, cabecera fija, max-height y scroll-width.
import {
  h,
  ref,
  reactive,
  computed,
  watch,
  onMounted,
  onBeforeUnmount,
  nextTick,
  isVNode,
} from 'vue';

const cls = name => `ve-table-${name}`;
const unit = value => (typeof value === 'number' ? `${value}px` : value);
const EVENT_NAMES = [
  'click',
  'dblclick',
  'contextmenu',
  'mouseenter',
  'mouseleave',
];

// Eventos personalizados -> listeners de Vue 3 (onClick...).
const toListeners = (events, after = {}) =>
  Object.fromEntries(
    EVENT_NAMES.map(name => [
      `on${name[0].toUpperCase()}${name.slice(1)}`,
      e => {
        if (events && typeof events[name] === 'function') events[name](e);
        if (after[name]) after[name](e);
      },
    ])
  );

// Vue 2 aplicaba al contenido JSX de las celdas (renderBodyCell...) los
// estilos scoped del componente que define las columnas; en Vue 3 ese
// contenido se crea dentro de la tabla y los perdería. Se le asigna el
// scopeId del componente dueño (el que usa <VeTable> en su plantilla).
const SCOPED = new WeakSet();
const withScope = (content, scopeId) => {
  if (!scopeId || content === null || content === undefined) return content;
  if (Array.isArray(content)) return content.map(c => withScope(c, scopeId));
  if (!isVNode(content)) return content;
  if (content.scopeId == null) content.scopeId = scopeId;
  const { children } = content;
  if (Array.isArray(children)) {
    content.children = children.map(c => withScope(c, scopeId));
  } else if (children && typeof children === 'object' && !isVNode(children)) {
    // slots de un componente: su contenido también es del dueño
    Object.keys(children).forEach(name => {
      const slot = children[name];
      if (typeof slot === 'function' && !SCOPED.has(slot)) {
        const scoped = (...args) => withScope(slot(...args), scopeId);
        SCOPED.add(scoped);
        Object.assign(scoped, slot);
        children[name] = scoped;
      }
    });
  }
  return content;
};

export default {
  name: 'VeTable',
  compatConfig: { MODE: 3 },
  props: {
    columns: { type: Array, required: true },
    tableData: { type: Array, required: true },
    footerData: { type: Array, default: () => [] },
    rowKeyFieldName: { type: String, default: null },
    scrollWidth: { type: [Number, String], default: null },
    maxHeight: { type: [Number, String], default: null },
    fixedHeader: { type: Boolean, default: true },
    fixedFooter: { type: Boolean, default: true },
    borderAround: { type: Boolean, default: true },
    borderX: { type: Boolean, default: true },
    borderY: { type: Boolean, default: false },
    eventCustomOption: { type: Object, default: () => null },
    cellStyleOption: { type: Object, default: () => null },
    rowStyleOption: { type: Object, default: () => null },
    sortOption: { type: Object, default: () => ({}) },
  },
  setup(props) {
    const container = ref(null);
    // Celdas de la fila de medida (no reactivo: lo llenan las refs al pintar).
    const measureCells = [];
    const realWidths = ref([]);
    const highlightRowKey = ref('');
    const scrolling = reactive({ left: false, right: false });
    const sortColumns = reactive({});

    const colgroups = computed(() => props.columns);
    const hasFixedColumn = computed(() =>
      colgroups.value.some(c => c.fixed === 'left' || c.fixed === 'right')
    );

    // Estado de ordenación: se reinicia con las columnas (como easytable).
    watch(
      colgroups,
      columns => {
        Object.keys(sortColumns).forEach(key => delete sortColumns[key]);
        columns.forEach(column => {
          if (typeof column.sortBy === 'string') {
            sortColumns[column.field] = column.sortBy;
          }
        });
      },
      { immediate: true }
    );

    const changeSort = column => {
      const { sortAlways, multipleSort, sortChange } = props.sortOption || {};
      const current = sortColumns[column.field];
      let next;
      if (sortAlways) next = current === 'asc' ? 'desc' : 'asc';
      else if (current === 'asc') next = 'desc';
      else next = current === 'desc' ? '' : 'asc';
      sortColumns[column.field] = next;
      if (!multipleSort) {
        Object.keys(sortColumns).forEach(field => {
          if (field !== column.field) sortColumns[field] = '';
        });
      }
      if (typeof sortChange === 'function') sortChange(sortColumns);
    };

    // Columnas fijas: desplazamiento según el ancho real de las columnas.
    const fixedOffset = (column, index) => {
      const columns = colgroups.value;
      const { fixed } = column;
      let total = 0;
      if (
        (fixed === 'left' && index > 0) ||
        (fixed === 'right' && index < columns.length - 1)
      ) {
        columns.forEach((item, i) => {
          const isBefore = fixed === 'left' ? i < index : i > index;
          if (isBefore && item.fixed === fixed)
            total += realWidths.value[i] || 0;
        });
        total = unit(total);
      }
      return {
        left: fixed === 'left' ? total : '',
        right: fixed === 'right' ? total : '',
      };
    };
    const fixedClasses = (column, base) => {
      const columns = colgroups.value;
      const { fixed } = column;
      const lefts = columns.filter(c => c.fixed === 'left');
      const rights = columns.filter(c => c.fixed === 'right');
      return {
        [cls(base)]: true,
        [cls('fixed-left')]: fixed === 'left',
        [cls('fixed-right')]: fixed === 'right',
        [cls('last-left-fixed-column')]:
          fixed === 'left' && lefts[lefts.length - 1]?.field === column.field,
        [cls('first-right-fixed-column')]:
          fixed === 'right' && rights[0]?.field === column.field,
      };
    };

    const setScrolling = () => {
      const el = container.value;
      if (!el || !hasFixedColumn.value) return;
      scrolling.left = el.scrollLeft > 0;
      scrolling.right = el.scrollWidth - el.clientWidth > el.scrollLeft;
    };
    const measure = () => {
      realWidths.value = measureCells.map(td => (td ? td.offsetWidth : 0));
      setScrolling();
    };

    let observer = null;
    onMounted(() => {
      measure();
      if (window.ResizeObserver) {
        observer = new ResizeObserver(() => measure());
        if (container.value) observer.observe(container.value);
        const table = container.value && container.value.querySelector('table');
        if (table) observer.observe(table);
      }
    });
    onBeforeUnmount(() => observer && observer.disconnect());
    watch(
      () => [props.tableData, props.columns],
      () => nextTick(measure)
    );

    const rowKey = (row, index) =>
      props.rowKeyFieldName ? row[props.rowKeyFieldName] : index;

    return {
      container,
      measureCells,
      highlightRowKey,
      scrolling,
      sortColumns,
      colgroups,
      hasFixedColumn,
      changeSort,
      fixedOffset,
      fixedClasses,
      setScrolling,
      rowKey,
    };
  },
  render() {
    const {
      colgroups,
      sortColumns,
      fixedOffset,
      fixedClasses,
      rowStyleOption,
      cellStyleOption,
      eventCustomOption,
      rowKeyFieldName,
    } = this;

    const ownerScope = this.$.vnode.scopeId;

    const colgroup = h(
      'colgroup',
      colgroups.map(column =>
        h('col', {
          key: column.key,
          style:
            column.width !== undefined
              ? { width: unit(column.width) }
              : undefined,
        })
      )
    );

    const sortContent = column => {
      if (!Object.keys(sortColumns).includes(column.field)) return null;
      const sortBy = sortColumns[column.field];
      const icon = (name, active) =>
        h('i', {
          class: [
            've-icon',
            `iconfont-vet icon-vet-${name}`,
            cls('sort-icon'),
            cls(
              name === 'sort-top-arrow' ? 'sort-icon-top' : 'sort-icon-bottom'
            ),
            active ? 'active' : '',
          ],
        });
      return h(
        'span',
        { class: cls('sort'), onClick: () => this.changeSort(column) },
        [
          icon('sort-top-arrow', sortBy === 'asc'),
          icon('sort-bottom-arrow', sortBy === 'desc'),
        ]
      );
    };

    const headerEvents = column =>
      eventCustomOption && eventCustomOption.headerCellEvents
        ? eventCustomOption.headerCellEvents({ column, rowIndex: 0 })
        : {};

    const thead = h(
      'thead',
      {
        class: {
          [cls('fixed-header')]: this.fixedHeader,
          [cls('header')]: true,
        },
      },
      [
        h(
          'tr',
          { class: cls('header-tr') },
          colgroups.map((column, index) => {
            const style = { 'text-align': column.align || 'center' };
            // Como vue-easytable: en la cabecera el desplazamiento de una
            // columna fija que no está en el borde no se aplicaba (calculaba
            // NaN y el navegador lo ignoraba); se conserva para verse igual.
            if (column.fixed) {
              const edge =
                (column.fixed === 'left' && index === 0) ||
                (column.fixed === 'right' && index === colgroups.length - 1);
              if (edge) Object.assign(style, fixedOffset(column, index));
            }
            if (this.fixedHeader) style.top = '0px';
            const headerClass = {
              ...fixedClasses(column, 'header-th'),
              [cls('last-column')]: index === colgroups.length - 1,
            };
            if (
              cellStyleOption &&
              typeof cellStyleOption.headerCellClass === 'function'
            ) {
              const custom = cellStyleOption.headerCellClass({
                column,
                rowIndex: 0,
              });
              if (custom) headerClass[custom] = true;
            }
            const content =
              typeof column.renderHeaderCell === 'function'
                ? withScope(column.renderHeaderCell({ column }, h), ownerScope)
                : column.title;
            return h(
              'th',
              {
                key: column.key,
                rowspan: 1,
                colspan: 1,
                class: headerClass,
                style,
                ...toListeners(headerEvents(column)),
              },
              [content, sortContent(column)]
            );
          })
        ),
      ]
    );

    const hover = rowStyleOption ? rowStyleOption.hoverHighlight : true;
    const clickHighlight = rowStyleOption
      ? rowStyleOption.clickHighlight
      : true;
    const stripe = rowStyleOption ? rowStyleOption.stripe : false;

    const measureRow = h(
      'tr',
      { style: { height: 0 } },
      colgroups.map((column, index) =>
        h('td', {
          key: column.key,
          ref: el => {
            this.measureCells[index] = el;
          },
          style: { padding: 0, border: 0, height: 0 },
        })
      )
    );

    const data = Array.isArray(this.tableData) ? this.tableData : [];
    const rows = data.map((row, rowIndex) => {
      const key = this.rowKey(row, rowIndex);
      const rowEvents =
        eventCustomOption && eventCustomOption.bodyRowEvents
          ? eventCustomOption.bodyRowEvents({ row, rowIndex })
          : {};
      const cells = colgroups.map((column, index) => {
        const style = { 'text-align': column.align || 'center' };
        if (column.fixed) Object.assign(style, fixedOffset(column, index));
        const tdClass = column.fixed
          ? fixedClasses(column, 'body-td')
          : { [cls('body-td')]: true };
        if (
          cellStyleOption &&
          typeof cellStyleOption.bodyCellClass === 'function'
        ) {
          const custom = cellStyleOption.bodyCellClass({
            row,
            column,
            rowIndex,
          });
          if (custom) tdClass[custom] = true;
        }
        const cellEvents =
          eventCustomOption && eventCustomOption.bodyCellEvents
            ? eventCustomOption.bodyCellEvents({ row, column, rowIndex })
            : {};
        const content =
          typeof column.renderBodyCell === 'function'
            ? withScope(
                column.renderBodyCell({ row, column, rowIndex }, h),
                ownerScope
              )
            : row[column.field];
        return h(
          'td',
          {
            key: column.key,
            rowspan: 1,
            colspan: 1,
            class: tdClass,
            style,
            ...toListeners(cellEvents),
          },
          [content]
        );
      });
      return h(
        'tr',
        {
          key: rowKeyFieldName ? key : rowIndex,
          'row-key': rowKeyFieldName ? key : undefined,
          class: {
            [cls('body-tr')]: true,
            [cls('tr-highlight')]:
              !!rowKeyFieldName &&
              this.highlightRowKey !== '' &&
              this.highlightRowKey === key,
          },
          ...toListeners(rowEvents, {
            click: () => {
              if (rowKeyFieldName) this.highlightRowKey = key;
            },
          }),
        },
        cells
      );
    });

    const tbody = h(
      'tbody',
      {
        class: {
          [cls('body')]: true,
          [cls('stripe')]: stripe === true,
          [cls('row-hover')]: hover !== false,
          [cls('row-highlight')]: clickHighlight !== false,
        },
      },
      [measureRow, ...rows]
    );

    const tfoot = h('tfoot', {
      class: { [cls('fixed-footer')]: this.fixedFooter, [cls('footer')]: true },
    });

    return h('div', { class: 've-table' }, [
      h(
        'div',
        {
          ref: 'container',
          class: {
            [cls('container')]: true,
            [cls('border-around')]: this.borderAround,
            [cls('container-left-scrolling')]: this.scrolling.left,
            [cls('container-right-scrolling')]: this.scrolling.right,
          },
          style: { 'max-height': unit(this.maxHeight) },
          onScroll: this.setScrolling,
        },
        [
          h(
            'table',
            {
              class: [
                cls('content'),
                {
                  [cls('border-x')]: this.borderX,
                  [cls('border-y')]: this.borderY,
                },
              ],
              style: { width: unit(this.scrollWidth) },
            },
            [colgroup, thead, tbody, tfoot]
          ),
        ]
      ),
    ]);
  },
};
