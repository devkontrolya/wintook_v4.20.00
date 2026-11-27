// @tickets_cases — Plan-Casos E1 (F6): rutas por clase y redirecciones neutras.
import { createRouter, createMemoryHistory } from 'vue-router';
import { routes } from './routes';
import { rememberCaseClass } from '../../../helper/caseClasses';

// vue-router 4: createMemoryHistory equivale al modo 'abstract' y
// router.resolve() devuelve la ruta directamente (ya no `.route`).
const router = createRouter({ history: createMemoryHistory(), routes });
const resolve = path => router.resolve(path);
// En vue-router 4 router.resolve() ya no sigue los `redirect` (en el 3 sí):
// se navega y se lee el destino ya redirigido en el primer guard, cancelando
// la navegación antes de cargar los componentes de las vistas.
const resolveRedirect = async location => {
  let target;
  const removeGuard = router.beforeEach(to => {
    target = to;
    return false;
  });
  await router.push(location);
  removeGuard();
  return target;
};

describe('gestorTickets routes', () => {
  beforeEach(() => window.localStorage.clear());

  it('resuelve las vistas por clase', () => {
    const list = resolve('/app/accounts/1/tickets/commercial/list');
    expect(list.name).toBe('gestorTickets_class_list');
    expect(list.params.caseClass).toBe('commercial');
    expect(resolve('/app/accounts/1/tickets/support/board').name).toBe(
      'gestorTickets_class_board'
    );
    expect(resolve('/app/accounts/1/tickets/support/metrics').name).toBe(
      'gestorTickets_class_metrics'
    );
  });

  it('no choca con el detalle de tipo ni con el detalle del caso', () => {
    expect(resolve('/app/accounts/1/tickets/types/5').name).toBe(
      'gestorTickets_type_detail'
    );
    expect(resolve('/app/accounts/1/tickets/123').name).toBe(
      'gestorTickets_detail'
    );
    expect(
      resolve('/app/accounts/1/tickets/work_order/list').params.caseClass
    ).toBe('work_order');
    // Sin coincidencia: vue-router 3 daba name null; el 4, undefined y sin matched.
    const none = resolve('/app/accounts/1/tickets/otra/list');
    expect(none.name).toBeUndefined();
    expect(none.matched).toHaveLength(0);
  });

  it('las rutas de siempre redirigen a la última clase usada (Soporte si no hay)', async () => {
    expect((await resolveRedirect('/app/accounts/1/tickets')).fullPath).toBe(
      '/app/accounts/1/tickets/support/list'
    );
    rememberCaseClass('1', 'commercial');
    expect(
      (await resolveRedirect('/app/accounts/1/tickets/kanban')).fullPath
    ).toBe('/app/accounts/1/tickets/commercial/board');
    expect(
      (
        await resolveRedirect({
          name: 'gestorTickets_metrics',
          params: { accountId: 1 },
        })
      ).fullPath
    ).toBe('/app/accounts/1/tickets/commercial/metrics');
  });
});
