// 2026-12-01 — «Configuración de cuenta» dentro de Tu empresa: Datos, Marca y Asistente son pestañas que muestran
// su parte de account/Index.vue; abre en «Datos».
import { shallowMount } from '@vue/test-utils';
import BusinessProfile from './BusinessProfile.vue';

// v4.20 (test-utils 2 ya no tiene la opción methods): load se reemplaza en el componente.
vi.spyOn(BusinessProfile.methods, 'load').mockImplementation(() => {});

const mountProfile = section =>
  shallowMount(BusinessProfile, {
    global: {
      mocks: {
        $t: key => key,
        $route: { query: section ? { section } : {} },
        $router: { replace: vi.fn(() => Promise.resolve()) },
      },
    },
  });

describe('BusinessProfile — pestañas', () => {
  it('abre en Datos, con todas las pestañas y el Asistente al final', () => {
    const wrapper = mountProfile();
    expect(wrapper.vm.sections.map(s => s.key)).toEqual([
      'datos',
      'marca',
      'modulos',
      'capacidades',
      'voz',
      'interno',
      'asistente',
    ]);
    expect(wrapper.vm.accountPart).toBe('data');
  });

  it('Marca y Asistente muestran su parte de la configuración de la cuenta', () => {
    expect(mountProfile('marca').vm.accountPart).toBe('brand');
    expect(mountProfile('asistente').vm.accountPart).toBe('assistant');
    expect(mountProfile('capacidades').vm.accountPart).toBe('');
  });
});
