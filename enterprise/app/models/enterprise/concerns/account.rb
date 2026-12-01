module Enterprise::Concerns::Account
  extend ActiveSupport::Concern

  included do
    has_many :sla_policies, dependent: :destroy_async
    has_many :applied_slas, dependent: :destroy_async
    has_many :custom_roles, dependent: :destroy_async

    def self.add_response_related_associations
      has_many :response_sources, dependent: :destroy_async
      has_many :response_documents, dependent: :destroy_async
      has_many :responses, dependent: :destroy_async
    end

    # Igual que en Enterprise::Concerns::Inbox: la extensión vector puede estar activa sin las
    # tablas del response bot; sin esta comprobación, borrar una cuenta falla.
    add_response_related_associations if Features::ResponseBotService.new.vector_extension_enabled? &&
                                         ActiveRecord::Base.connection.table_exists?(:response_sources)
  end
end
