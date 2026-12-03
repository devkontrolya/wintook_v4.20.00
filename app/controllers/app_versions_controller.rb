# frozen_string_literal: true

# Versión del front que sirve el servidor, para que Dali y Mi ruta (abiertas en el celular, a veces por días)
# avisen «Hay una versión nueva · Actualizar». Es el archivo compilado de la aplicación: cambia con cada
# despliegue del front. Sin sesión y sin caché.
#   GET /app_version → { pack: '/vite/assets/application-40dee76a.js' }
# v4.20: el front lo compila Vite (vite_ruby), ya no Webpacker.
class AppVersionsController < ActionController::API
  def show
    response.headers['Cache-Control'] = 'no-store'
    render json: { pack: current_pack }
  end

  private

  def current_pack
    ViteRuby.instance.manifest.path_for('application', type: :javascript)
  rescue StandardError
    nil
  end
end
