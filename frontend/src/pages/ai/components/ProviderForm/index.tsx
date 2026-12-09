import { OptionItem } from '@/interfaces/common';
import { ProxyServer } from '@/interfaces/proxy-server';
import { Service, serviceToString } from '@/interfaces/service';
import { getGatewayServices } from '@/services';
import { getProxyServers } from '@/services/proxy-server';
import { resolveLlmProviderTokenPayload, resolveWriteOnlyScalar } from '@/utils/write-only';
import { MinusCircleOutlined, PlusOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { AutoComplete, Button, Empty, Form, Input, InputNumber, Modal, Select, Switch, Tooltip, Typography } from 'antd';
import { useRequest } from 'ice';
import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { aiModelProviders, builtInProviderConfigKeys } from '../../configs';

const { TextArea } = Input;
const { Text, Link } = Typography;

const protocolList = [
  { label: "openai/v1", value: "openai/v1" },
  { label: "original", value: "original" },
];

const ProviderForm: React.FC = forwardRef((props: { value: any }, ref) => {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [failoverEnabled, setFailoverEnabled] = useState(false);
  const [secretRefModalVisible, setSecretRefModalVisible] = useState(false);
  const [providerType, setProviderType] = useState<string | null>();
  const [openaiServerType, setOpenaiServerType] = useState<string | null>();
  const [openaiCustomServerType, setOpenaiCustomServerType] = useState<string | null>();
  const [claudeServerType, setClaudeServerType] = useState<string | null>();
  const [qwenServerType, setQwenServerType] = useState<string | null>();
  const [providerConfig, setProviderConfig] = useState<object | null>();
  const [clearSecretRequests, setClearSecretRequests] = useState<Record<string, boolean>>({});
  // Preserve rawConfigs fields that have no corresponding form control (e.g. fields
  // set directly via API). They are merged back on submit so UI edits don't erase them.
  const originalRawConfigsRef = useRef<Record<string, any>>({});
  const [proxyServerOptions, setProxyServerOptions] = useState<OptionItem[] | null>();
  const proxyServersResult = useRequest(getProxyServers, {
    manual: true,
    onSuccess: (proxyServers: ProxyServer[]) => {
      proxyServers = proxyServers || [];
      const options = [{ label: t('serviceSource.serviceSourceForm.proxyServerNone'), value: '' }];
      proxyServers.sort((a, b) => a.name.localeCompare(b.name));
      options.push(...proxyServers.map(proxyServer => ({ label: proxyServer.name, value: proxyServer.name })));
      setProxyServerOptions(options);
    },
  });
  const [services, setServices] = useState<Map<string, Service> | null>();
  const [serviceOptions, setServiceOptions] = useState<OptionItem[]>();
  const serviceResult = useRequest(getGatewayServices, {
    manual: true,
    onSuccess: (svcs: Service[]) => {
      svcs = svcs || [];
      svcs.sort((a, b) => a.name.localeCompare(b.name));
      const options: OptionItem[] = [];
      const serviceMap = new Map<string, Service>()
      svcs.forEach(service => {
        const text = serviceToString(service);
        if (serviceMap.has(text)) {
          // Ignore duplicated keys to avoid UI refresh issues.
          return;
        }
        serviceMap.set(text, service);
        options.push({ label: text, value: text });
      });
      setServices(serviceMap);
      setServiceOptions(options);
    },
  });

  const resetForm = () => {
    form.resetFields();
    form.setFieldsValue({
      tokens: [""],
      proxyName: '',
    });
    setFailoverEnabled(false);
    setClearSecretRequests({});
    setProviderType(null);
    onProviderTypeChanged(null);
    setProviderConfig(null);
    setOpenaiServerType(null);
    setOpenaiCustomServerType(null);
    onOpenaiServerTypeChanged(null);
    setClaudeServerType(null);
    onClaudeServerTypeChanged(null);
    onQwenServerTypeChanged(null);
  };

  useEffect(() => {
    form.resetFields();
    if (proxyServerOptions == null) {
      proxyServersResult.run();
    }
    if (serviceOptions == null) {
      serviceResult.run();
    }
    originalRawConfigsRef.current = {}
    setClearSecretRequests({});
    if (props.value) {
      const {
        name,
        type,
        protocol,
        tokens,
        tokenFailoverConfig = {},
        proxyName = '',
        rawConfigs = {},
      } = props.value;
      originalRawConfigsRef.current = rawConfigs || {};
      const {
        failureThreshold,
        successThreshold,
        healthCheckInterval,
        healthCheckTimeout,
        healthCheckModel,
      } = tokenFailoverConfig ?? {};

      // providerConfig cannot be used here directly because it is not updated yet
      const newProviderConfig = getProviderConfigByType(type);
      if (newProviderConfig && typeof newProviderConfig.parseRawConfigs === 'function' && rawConfigs) {
        newProviderConfig.parseRawConfigs(rawConfigs);
      }

      const localFailoverEnabled = !!tokenFailoverConfig?.enabled;
      setFailoverEnabled(localFailoverEnabled);

      // Must have provide type initialized first,
      // because it may reset the following OpenAI custom configs
      onProviderTypeChanged(type);

      if (type === 'openai') {
        let openaiServerTypeValue = 'official';
        let openaiCustomServerTypeValue = 'url';

        rawConfigs.openaiCustomUrls = [];
        if (rawConfigs && rawConfigs.openaiCustomUrl) {
          openaiServerTypeValue = 'custom';
          rawConfigs.openaiCustomUrls.push(rawConfigs.openaiCustomUrl);
          if (Array.isArray(rawConfigs.openaiExtraCustomUrls)) {
            rawConfigs.openaiCustomUrls.push(...rawConfigs.openaiExtraCustomUrls);
          }
          if (rawConfigs.openaiCustomServiceName) {
            openaiCustomServerTypeValue = 'service';
            rawConfigs.openaiCustomService = rawConfigs.openaiCustomServicePort
              ? `${rawConfigs.openaiCustomServiceName}:${rawConfigs.openaiCustomServicePort}`
              : rawConfigs.openaiCustomServiceName;
            try {
              let url = new URL(rawConfigs.openaiCustomUrl);
              // If the port is the default one for the given protocol,. url.host will have it stripped.
              const defaultHosts = [rawConfigs.openaiCustomService, rawConfigs.openaiCustomServiceName];
              rawConfigs.openaiCustomServiceHost = defaultHosts.indexOf(url.host) === -1 ? url.host : '';
              rawConfigs.openaiCustomServicePath = url.pathname;
            } catch (e) {
              console.log(`failed to parse openaiCustomUrl: ${rawConfigs.openaiCustomUrl}`, e);
            }
          }
        }
        if (rawConfigs.openaiCustomUrls.length === 0) {
          rawConfigs.openaiCustomUrls.push('');
        }

        form.setFieldValue('openaiServerType', openaiServerTypeValue);
        onOpenaiServerTypeChanged(openaiServerTypeValue)
        form.setFieldValue('openaiCustomServerType', openaiCustomServerTypeValue);
        onOpenaiCustomServerTypeChanged(openaiCustomServerTypeValue);
      } else if (type === 'vllm') {
        rawConfigs.vllmCustomUrls = [];
        if (rawConfigs && rawConfigs.vllmCustomUrl) {
          rawConfigs.vllmCustomUrls.push(rawConfigs.vllmCustomUrl);
          if (Array.isArray(rawConfigs.vllmExtraCustomUrls)) {
            rawConfigs.vllmCustomUrls.push(...rawConfigs.vllmExtraCustomUrls);
          }
        }
        if (rawConfigs.vllmCustomUrls.length === 0) {
          rawConfigs.vllmCustomUrls.push('');
        }
      } else if (type === 'claude') {
        let claudeServerTypeValue = 'official';
        if (rawConfigs && rawConfigs.claudeCustomUrl) {
          claudeServerTypeValue = 'custom';
        } else if (rawConfigs && (rawConfigs.providerDomain || rawConfigs.providerBasePath)) {
          claudeServerTypeValue = 'custom';
          let path = '/';
          if (rawConfigs.providerBasePath != null && String(rawConfigs.providerBasePath).trim() !== '') {
            path = rawConfigs.providerBasePath.startsWith('/')
              ? rawConfigs.providerBasePath
              : `/${rawConfigs.providerBasePath}`;
          }
          const host = rawConfigs.providerDomain || 'api.anthropic.com';
          rawConfigs.claudeCustomUrl = `https://${host}${path}`;
        }

        form.setFieldValue('claudeServerType', claudeServerTypeValue);
        onClaudeServerTypeChanged(claudeServerTypeValue);
      }

      if (type === 'qwen') {
        let qwenServerTypeValue = 'official';

        if (rawConfigs && rawConfigs.qwenDomain) qwenServerTypeValue = 'custom';

        form.setFieldValue('qwenServerType', qwenServerTypeValue);
        onQwenServerTypeChanged(qwenServerTypeValue);
      }

      form.setFieldsValue({
        name,
        type,
        protocol,
        tokens: tokens && tokens.length && tokens || [""],
        failoverEnabled: localFailoverEnabled,
        failureThreshold: failureThreshold || 1,
        successThreshold: successThreshold || 1,
        healthCheckInterval: healthCheckInterval || 5000,
        healthCheckTimeout: healthCheckTimeout || 10000,
        healthCheckModel,
        proxyName: proxyName || '',
        rawConfigs,
      });
    }

    return () => {
      resetForm();
    }
  }, [props.value]);

  useImperativeHandle(ref, () => ({
    reset: () => {
      resetForm();
    },
    handleSubmit: async () => {
      const values = await form.validateFields();

      if (values.type === 'openai' && values.rawConfigs && values.rawConfigs.openaiCustomService) {
        values.rawConfigs.openaiCustomServiceObj = services?.get(values.rawConfigs.openaiCustomService) || null;
        delete values.rawConfigs.openaiCustomService;
      }

      if (providerConfig && typeof providerConfig.normalizeRawConfigs === 'function' && values.rawConfigs) {
        providerConfig.normalizeRawConfigs(values.rawConfigs);
      }

      // Only keep keys from the original that the current provider doesn't support.
      const supportedKeys = new Set(builtInProviderConfigKeys);
      (providerConfig?.customRawConfigsKeys || []).forEach(key => supportedKeys.add(key));
      const filteredOriginal: Record<string, any> = {};
      for (const key of Object.keys(originalRawConfigsRef.current)) {
        if (!supportedKeys.has(key)) {
          filteredOriginal[key] = originalRawConfigsRef.current[key];
        }
      }

      const tokenPayload = resolveLlmProviderTokenPayload(
        values.tokens,
        Boolean(props.value),
        clearSecretRequests.tokens,
      );

      const result = {
        type: values.type,
        name: values.name,
        tokens: tokenPayload.tokens,
        append: tokenPayload.append,
        version: 0,
        protocol: values.protocol,
        tokenFailoverConfig: {
          enabled: values.failoverEnabled,
          failureThreshold: values.failureThreshold,
          successThreshold: values.successThreshold,
          healthCheckInterval: values.healthCheckInterval,
          healthCheckTimeout: values.healthCheckTimeout,
          healthCheckModel: values.healthCheckModel,
        },
        proxyName: values.proxyName,
        // Merge unknown extra fields (set via API, not exposed in the form) back into
        // rawConfigs so they are not silently dropped when the user saves via the UI.
        rawConfigs: { ...filteredOriginal, ...(values.rawConfigs || {}) },
      };

      const scalarSecretKeys = getScalarSecretKeys(values.type);
      for (const key of scalarSecretKeys) {
        result.rawConfigs[key] = resolveWriteOnlyScalar(values.rawConfigs?.[key], clearSecretRequests[key]);
      }

      return result;
    },
  }));

  function onOpenaiServerTypeChanged(value: string | null) {
    setOpenaiServerType(value);
  }

  function onOpenaiCustomServerTypeChanged(value: string | null) {
    setOpenaiCustomServerType(value);
  }

  function onClaudeServerTypeChanged(value: string | null) {
    setClaudeServerType(value);
  }

  function onQwenServerTypeChanged(value: string | null) {
    setQwenServerType(value);
  }

  function onProviderTypeChanged(value: string | null) {
    setProviderType(value);
    setProviderConfig(getProviderConfigByType(value));

    if (value === 'openai') {
      openaiServerType || setOpenaiServerType('official');
      openaiCustomServerType || setOpenaiCustomServerType('url');
    } else if (value === 'claude') {
      claudeServerType || setClaudeServerType('official');
    }
  }

  function getProviderConfigByType(type: string | null) {
    return aiModelProviders.find(p => p.value === type) || null;
  }

  function getScalarSecretKeys(type: string | null) {
    if (type === 'bedrock') {
      return ['awsAccessKey', 'awsSecretKey'];
    }
    if (type === 'vertex') {
      return ['vertexAuthKey'];
    }
    return [];
  }

  function updateSecretClearRequest(key: string, clearRequested: boolean) {
    setClearSecretRequests(previous => ({ ...previous, [key]: clearRequested }));
    if (!clearRequested) {
      return;
    }
    if (key === 'tokens') {
      form.setFieldValue('tokens', ['']);
    } else {
      form.setFieldValue(['rawConfigs', key], '');
    }
  }

  function openSecretRefModal() {
    setSecretRefModalVisible(true);
  }

  function closeSecretRefModal() {
    setSecretRefModalVisible(false);
  }

  return (
    <Form
      form={form}
      layout="vertical"
    >
      {/* 大模型供应商 */}
      <Form.Item
        label={t('llmProvider.providerForm.label.type')}
        required
        name="type"
        rules={[
          {
            required: true,
            message: t('llmProvider.providerForm.rules.typeRequired'),
          },
        ]}
      >
        <Select
          disabled={props.value}
          onChange={onProviderTypeChanged}
        >
          {
            aiModelProviders.filter(item => item.enabled !== false).map((item) => {
              const key = `llmProvider.providerTypes.${item.value}`;
              let text = t(key);
              text = text !== key ? text : item.label;
              return (
                <Select.Option
                  key={item.value}
                  value={item.value}
                >
                  {text}
                </Select.Option>
              )
            })
          }
        </Select>
      </Form.Item>

      {/* 服务名称 */}
      <Form.Item
        label={t('llmProvider.providerForm.label.serviceName')}
        required
        name="name"
        rules={[
          {
            required: true,
            message: t('llmProvider.providerForm.rules.serviceNameRequired'),
          },
          {
            validator: (_, value) => {
              // Skip pattern validation when editing to maintain compatibility with existing non-ASCII names
              if (!props.value) {
                const pattern = /^[a-zA-Z0-9](?:[a-zA-Z0-9.-]{0,61}[a-zA-Z0-9])?$/;
                if (value && !pattern.test(value)) {
                  return Promise.reject(t('llmProvider.providerForm.rules.invalidNamePattern'));
                }
              }
              if (value && value.includes('/')) {
                return Promise.reject(t('llmProvider.providerForm.rules.serviceNameNoSlash'));
              }
              return Promise.resolve();
            },
          },
        ]}
      >
        <Input
          showCount
          allowClear
          maxLength={200}
          disabled={props.value}
        />
      </Form.Item>

      {/* 协议 */}
      <Form.Item
        label={t('llmProvider.providerForm.label.protocol')}
        required
        name="protocol"
        initialValue={protocolList[0].value}
      >
        <Select
          placeholder={t('llmProvider.providerForm.rules.protocol')}
        >
          {protocolList.map(item => (
            <Select.Option key={item.value} value={item.value}>
              {item.label}
            </Select.Option>
          ))}
        </Select>
      </Form.Item>

      {/* 凭证 */}
      {
        providerConfig && !providerConfig.useCustomCredentials &&
        <Form.List name="tokens" initialValue={[null]}>
          {(fields, { add, remove }, { errors }) => (
            <>
              {props.value && (
                <div style={{ marginBottom: '0.5rem' }}>
                  <Text type="secondary">
                    {t('llmProvider.configuredCount', { count: props.value.tokenCount || 0 })}
                    {' '}
                    {t('llmProvider.providerForm.leaveBlankToKeep')}
                  </Text>
                  {!!props.value.tokenCount && (
                    <Text type="secondary">
                      {' '}
                      {t('llmProvider.providerForm.appendToExisting')}
                    </Text>
                  )}
                  {!!props.value.tokenCount && (
                    <Link
                      style={{ marginLeft: '0.5rem' }}
                      onClick={() => updateSecretClearRequest('tokens', !clearSecretRequests.tokens)}
                    >
                      {t(clearSecretRequests.tokens
                        ? 'llmProvider.providerForm.keepTokens'
                        : 'llmProvider.providerForm.clearTokens')}
                    </Link>
                  )}
                </div>
              )}
              {!fields.length ?
                <div
                  style={{ marginBottom: '8px' }}
                >
                  {t('llmProvider.columns.tokens')}
                </div> : null
              }

              {fields.map((field, index) => (
                <Form.Item
                  label={index === 0 ? t('llmProvider.columns.tokens') : ''}
                  required={false}
                  key={field.key}
                  style={{ marginBottom: '0.5rem' }}
                >
                  <Form.Item
                    {...field}
                    validateTrigger={['onChange', 'onBlur']}
                    rules={[
                      {
                        validator(rule, value) {
                          if (value) {
                            return Promise.resolve();
                          }
                          if (props.value && (props.value.tokenCount > 0 || clearSecretRequests.tokens)) {
                            return Promise.resolve();
                          }
                          if (providerConfig) {
                            if (providerConfig.tokenRequired === false) {
                              return Promise.resolve();
                            }
                            if (typeof providerConfig.isTokenRequired === 'function' && !providerConfig.isTokenRequired(form.getFieldsValue())) {
                              return Promise.resolve();
                            }
                          }
                          return Promise.reject(t('llmProvider.providerForm.rules.tokenRequired'));
                        },
                      },
                    ]}
                    noStyle
                  >
                    <Input
                      style={{ width: '94%' }}
                      onChange={() => updateSecretClearRequest('tokens', false)}
                    />
                  </Form.Item>
                  {/* 删除按钮 */}
                  <div style={{ display: "inline-block", width: '6%', textAlign: 'right' }}>
                    <Button
                      type="dashed"
                      disabled={!(fields.length > 1)}
                      onClick={() => remove(field.name)}
                      icon={<MinusCircleOutlined />}
                    />
                  </div>
                </Form.Item>
              ))}

              {/* 添加按钮 */}
              <Form.Item>
                <Button
                  type="dashed"
                  onClick={() => add()}
                  icon={<PlusOutlined />}
                />
                <Form.ErrorList errors={errors} />
                <div style={{ marginTop: '1rem' }}>
                  <Link onClick={openSecretRefModal}>{t("llmProvider.providerForm.secretRefModal.entry")}</Link>
                </div>
              </Form.Item>
            </>
          )}
        </Form.List>
      }

      {
        providerType === 'openai' && (
          <>
            <Form.Item
              label={t('llmProvider.providerForm.label.openaiServerType')}
              required
              name="openaiServerType"
              initialValue="official"
            >
              <Select
                onChange={onOpenaiServerTypeChanged}
              >
                <Select.Option value="official">{t("llmProvider.providerForm.openaiServerType.official")}</Select.Option>
                <Select.Option value="custom">{t("llmProvider.providerForm.openaiServerType.custom")}</Select.Option>
              </Select>
            </Form.Item>
            {
              openaiServerType === "custom" && (
                <>
                  <Form.Item
                    label={t('llmProvider.providerForm.label.openaiCustomServerType')}
                    required
                    name="openaiCustomServerType"
                    initialValue="url"
                  >
                    <Select
                      onChange={onOpenaiCustomServerTypeChanged}
                    >
                      <Select.Option value="url">{t("llmProvider.providerForm.openaiCustomServerType.url")}</Select.Option>
                      <Select.Option value="service">{t("llmProvider.providerForm.openaiCustomServerType.service")}</Select.Option>
                    </Select>
                  </Form.Item>
                  {
                    openaiCustomServerType === "url" && (
                      <Form.List
                        name={["rawConfigs", "openaiCustomUrls"]}
                        initialValue={[null]}
                        rules={[
                          {
                            validator(rule, value) {
                              let protocol = '';
                              let contextPath = '';
                              for (const item of value) {
                                if (!item) {
                                  continue;
                                }
                                let url;
                                try {
                                  url = new URL(item);
                                } catch (e) {
                                  return Promise.reject(t('llmProvider.providerForm.rules.invalidOpenaiCustomUrl') + item)
                                }
                                if (value.length > 1
                                  && !/^(\b25[0-5]|\b2[0-4][0-9]|\b[01]?[0-9][0-9]?)(\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)){3}$/
                                    .test(url.hostname)) {
                                  return Promise.reject(t('llmProvider.providerForm.rules.openaiCustomUrlMultipleValuesWithIpOnly'))
                                }
                                if (protocol && url.protocol !== protocol) {
                                  return Promise.reject(t('llmProvider.providerForm.rules.openaiCustomUrlInconsistentProtocols'))
                                }
                                protocol = url.protocol;
                                if (contextPath && url.pathname !== contextPath) {
                                  return Promise.reject(t('llmProvider.providerForm.rules.openaiCustomUrlInconsistentContextPaths'))
                                }
                                contextPath = url.pathname;
                              }
                              return Promise.resolve();
                            },
                          },
                        ]}
                      >
                        {(fields, { add, remove }, { errors }) => (
                          <>
                            {!fields.length ?
                              <div
                                style={{ marginBottom: '8px' }}
                              >
                                {t('llmProvider.providerForm.label.openaiCustomUrl')}
                              </div> : null
                            }

                            {fields.map((field, index) => (
                              <Form.Item
                                label={index === 0 ? t('llmProvider.providerForm.label.openaiCustomUrl') : ''}
                                required
                                key={index}
                                style={{ marginBottom: '0.5rem' }}
                              >
                                <Form.Item
                                  {...field}
                                  noStyle
                                  rules={[
                                    {
                                      required: true,
                                      pattern: /http(s)?:\/\/.+/,
                                      message: t('llmProvider.providerForm.rules.openaiCustomUrlRequired') || '',
                                    },
                                  ]}
                                >
                                  <Input
                                    allowClear
                                    type="url"
                                    style={{ width: '94%' }}
                                    placeholder={t('llmProvider.providerForm.placeholder.openaiCustomUrlPlaceholder') || ''}
                                  />
                                </Form.Item>
                                <div style={{ display: "inline-block", width: '6%', textAlign: 'right' }}>
                                  <Button
                                    type="dashed"
                                    disabled={!(fields.length > 1)}
                                    onClick={() => remove(field.name)}
                                    icon={<MinusCircleOutlined />}
                                  />
                                </div>
                              </Form.Item>
                            ))}
                            <Form.Item>
                              <Button
                                type="dashed"
                                onClick={() => add()}
                                icon={<PlusOutlined />}
                              />
                              <Form.ErrorList errors={errors} />
                            </Form.Item>
                          </>
                        )}
                      </Form.List>
                    )
                  }
                  {
                    openaiCustomServerType === "service" && (
                      <>
                        <Form.Item
                          label={t('llmProvider.providerForm.label.openaiCustomService')}
                          required
                          name={["rawConfigs", "openaiCustomService"]}
                          rules={[
                            {
                              required: true,
                              message: t('llmProvider.providerForm.rules.openaiCustomServiceRequired') || '',
                            },
                          ]}
                        >
                          <Select
                            showSearch
                            allowClear
                            options={serviceOptions}
                          />
                        </Form.Item>
                        <Form.Item
                          label={t('llmProvider.providerForm.label.openaiCustomServicePath')}
                          required
                          name={["rawConfigs", "openaiCustomServicePath"]}
                          rules={[
                            {
                              required: true,
                              message: t('llmProvider.providerForm.rules.openaiCustomServicePathRequired') || '',
                            },
                          ]}
                        >
                          <Input
                            allowClear
                            placeholder={t('llmProvider.providerForm.placeholder.openaiCustomServicePathPlaceholder') || ''}
                            max={256}
                          />
                        </Form.Item>
                        <Form.Item
                          label={t('llmProvider.providerForm.label.openaiCustomServiceHost')}
                          name={["rawConfigs", "openaiCustomServiceHost"]}
                        >
                          <Input
                            allowClear
                            placeholder={t('llmProvider.providerForm.placeholder.openaiCustomServiceHostPlaceholder') || ''}
                            max={256}
                          />
                        </Form.Item>
                      </>
                    )
                  }
                </>
              )
            }
          </>
        )
      }

      {
        providerType === 'qwen' && (
          <>
            <Form.Item
              label={t('llmProvider.providerForm.label.qwenEnableSearch')}
              name={["rawConfigs", "qwenEnableSearch"]}
              valuePropName="checked"
              initialValue={false}
            >
              <Switch />
            </Form.Item>
            <Form.Item
              label={t('llmProvider.providerForm.label.qwenEnableCompatible')}
              tooltip={t('llmProvider.providerForm.tooltips.qwenEnableCompatibleTooltip')}
              name={["rawConfigs", "qwenEnableCompatible"]}
              valuePropName="checked"
              initialValue
            >
              <Switch />
            </Form.Item>
            <Form.List
              name={["rawConfigs", "qwenFileIds"]}
              initialValue={[]}
            >
              {(fields, { add, remove }, { errors }) => (
                <>
                  {
                    !fields.length ? (
                      <div style={{ marginBottom: '8px', display: 'flex', alignItems: 'center' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center' }}>
                          {t('llmProvider.providerForm.label.qwenFileIds')}
                        </span>
                        <Tooltip
                          title={t('llmProvider.providerForm.tooltips.qwenFileIdsTooltip')}
                          placement="top"
                        >
                          <QuestionCircleOutlined style={{ marginLeft: 4, color: 'rgba(0, 0, 0, 0.45)', cursor: 'help' }} />
                        </Tooltip>
                      </div>
                    ) : null
                  }
                  {fields.map((field, index) => (
                    <Form.Item
                      label={index === 0 ? t('llmProvider.providerForm.label.qwenFileIds') : ''}
                      tooltip={index === 0 ? t('llmProvider.providerForm.tooltips.qwenFileIdsTooltip') : ''}
                      key={index}
                      style={{ marginBottom: '0.5rem' }}
                    >
                      <Form.Item
                        {...field}
                        noStyle
                        rules={[
                          {
                            required: true,
                            message: t('llmProvider.providerForm.rules.qwenFileIdRequired') || '',
                          },
                        ]}
                      >
                        <Input
                          allowClear
                          maxLength={256}
                          style={{ width: '94%' }}
                          placeholder={t('llmProvider.providerForm.placeholder.qwenFileIdsPlaceholder') + (index + 1).toString() || ''}
                        />
                      </Form.Item>
                      <div style={{ display: "inline-block", width: '6%', textAlign: 'right' }}>
                        <Button
                          type="dashed"
                          disabled={!(fields.length > 0)}
                          onClick={() => remove(field.name)}
                          icon={<MinusCircleOutlined />}
                        />
                      </div>
                    </Form.Item>
                  ))}
                  <Form.Item>
                    <Button
                      type="dashed"
                      onClick={() => add()}
                      icon={<PlusOutlined />}
                    />
                    <Form.ErrorList errors={errors} />
                  </Form.Item>
                </>
              )}
            </Form.List>
            <Form.Item
              label={t('llmProvider.providerForm.label.qwenServerType')}
              required
              name="qwenServerType"
              initialValue="official"
            >
              <Select
                onChange={onQwenServerTypeChanged}
              >
                <Select.Option value="official">{t("llmProvider.providerForm.qwenServerType.official")}</Select.Option>
                <Select.Option value="custom">{t("llmProvider.providerForm.qwenServerType.custom")}</Select.Option>
              </Select>
            </Form.Item>
            {
              qwenServerType === "custom" && (
                <>
                  <Form.Item
                    label={t('llmProvider.providerForm.label.qwenDomain')}
                    name={["rawConfigs", "qwenDomain"]}
                    rules={[
                      {
                        required: true,
                        pattern: /^.+\..+$/,
                        message: t('llmProvider.providerForm.rules.qwenDomainRequired') || '',
                      },
                    ]}
                  >
                    <Input
                      allowClear
                      maxLength={256}
                      placeholder={t('llmProvider.providerForm.placeholder.qwenDomainPlaceholder') || ''}
                    />
                  </Form.Item>
                </>
              )
            }
            <Form.Item
              label={t('llmProvider.providerForm.label.reasoningContentMode')}
              tooltip={t('llmProvider.providerForm.tooltips.reasoningContentModeTooltip')}
              name={["rawConfigs", "reasoningContentMode"]}
            >
              <Select
                allowClear
                placeholder={t('llmProvider.providerForm.placeholder.reasoningContentModePlaceholder') || ''}
                options={[
                  { label: t('llmProvider.providerForm.label.reasoningModePassthrough'), value: 'passthrough' },
                  { label: t('llmProvider.providerForm.label.reasoningModeIgnore'), value: 'ignore' },
                  { label: t('llmProvider.providerForm.label.reasoningModeConcat'), value: 'concat' },
                ]}
              />
            </Form.Item>
          </>
        )
      }

      {
        providerType === 'azure' && (
          <>
            <Form.Item
              label={t('llmProvider.providerForm.label.azureServiceUrl')}
              required
              name={["rawConfigs", "azureServiceUrl"]}
              rules={[
                {
                  required: true,
                  message: t('llmProvider.providerForm.rules.azureServiceUrlRequired'),
                },
                {
                  validator: (_, value) => {
                    if (!value) {
                      return Promise.resolve();
                    }
                    try {
                      const url = new URL(value);
                      const apiVersion = url.searchParams.get('api-version');
                      if (!apiVersion || apiVersion.trim() === '') {
                        return Promise.reject(t('llmProvider.providerForm.rules.azureServiceUrlMissingApiVersion'));
                      }
                      return Promise.resolve();
                    } catch (e) {
                      return Promise.reject(t('llmProvider.providerForm.rules.azureServiceUrlInvalid'));
                    }
                  },
                },
              ]}
            >
              <Input
                allowClear
                type="url"
                placeholder={t('llmProvider.providerForm.placeholder.azureServiceUrlPlaceholder')}
              />
            </Form.Item>
          </>
        )
      }

      {
        providerType === 'zhipuai' && (
          <>
            <Form.Item
              label={t('llmProvider.providerForm.label.zhipuDomain')}
              tooltip={t('llmProvider.providerForm.tooltips.zhipuDomainTooltip')}
              name={["rawConfigs", "zhipuDomain"]}
            >
              <Input
                allowClear
                maxLength={256}
                placeholder={t('llmProvider.providerForm.placeholder.zhipuDomainPlaceholder') || ''}
              />
            </Form.Item>
            <Form.Item
              label={t('llmProvider.providerForm.label.zhipuCodePlanMode')}
              tooltip={t('llmProvider.providerForm.tooltips.zhipuCodePlanModeTooltip')}
              name={["rawConfigs", "zhipuCodePlanMode"]}
              valuePropName="checked"
              initialValue
            >
              <Switch />
            </Form.Item>
          </>
        )
      }

      {
        providerType === 'claude' && (
          <>
            <Form.Item
              label={t('llmProvider.providerForm.label.claudeServerType')}
              required
              name="claudeServerType"
              initialValue="official"
            >
              <Select
                onChange={onClaudeServerTypeChanged}
              >
                <Select.Option value="official">{t('llmProvider.providerForm.claudeServerType.official')}</Select.Option>
                <Select.Option value="custom">{t('llmProvider.providerForm.claudeServerType.custom')}</Select.Option>
              </Select>
            </Form.Item>
            {
              claudeServerType === 'custom' && (
                <>
                  <Form.Item
                    label={t('llmProvider.providerForm.label.claudeCustomUrl')}
                    name={['rawConfigs', 'claudeCustomUrl']}
                    rules={[
                      {
                        required: true,
                        pattern: /http(s)?:\/\/.+/,
                        message: t('llmProvider.providerForm.rules.claudeCustomUrlRequired') || '',
                      },
                    ]}
                  >
                    <Input
                      allowClear
                      type="url"
                      maxLength={256}
                      placeholder={t('llmProvider.providerForm.placeholder.claudeCustomUrlPlaceholder') || ''}
                    />
                  </Form.Item>
                </>
              )
            }
            <Form.Item
              label={t('llmProvider.providerForm.label.claudeVersion')}
              tooltip={t('llmProvider.providerForm.tooltips.claudeVersionTooltip')}
              name={["rawConfigs", "claudeVersion"]}
              initialValue="2023-06-01"
            >
              <Input
                allowClear
                maxLength={64}
                placeholder="2023-06-01"
              />
            </Form.Item>
            <Form.Item
              label={t('llmProvider.providerForm.label.claudeCodeMode')}
              tooltip={t('llmProvider.providerForm.tooltips.claudeCodeModeTooltip')}
              name={["rawConfigs", "claudeCodeMode"]}
              valuePropName="checked"
              initialValue={false}
            >
              <Switch />
            </Form.Item>
          </>
        )
      }

      {
        providerType === 'ollama' && (
          <>
            <Form.Item
              label={t('llmProvider.providerForm.label.ollamaServerHost')}
              required
              name={["rawConfigs", "ollamaServerHost"]}
              rules={[
                {
                  required: true,
                  message: t('llmProvider.providerForm.rules.ollamaServerHostRequired'),
                },
              ]}
            >
              <Input
                showCount
                allowClear
                maxLength={256}
                placeholder={t('llmProvider.providerForm.placeholder.ollamaServerHostPlaceholder')}
              />
            </Form.Item>
            <Form.Item
              label={t('llmProvider.providerForm.label.ollamaServerPort')}
              required
              name={["rawConfigs", "ollamaServerPort"]}
              rules={[
                {
                  required: true,
                  message: t('llmProvider.providerForm.rules.ollamaServerPortRequired'),
                },
              ]}
            >
              <Input
                allowClear
                type="number"
                min={1}
                max={65535}
              />
            </Form.Item>
          </>
        )
      }

      {
        providerType === 'bedrock' && (
          <>
            <Form.Item
              label={t('llmProvider.providerForm.label.awsRegion')}
              required
              name={["rawConfigs", "awsRegion"]}
              rules={[
                {
                  required: true,
                  message: t('llmProvider.providerForm.rules.awsRegionRequired'),
                },
              ]}
            >
              <AutoComplete
                options={providerConfig.availableRegions.map(r => ({ label: r, value: r }))}
                filterOption={(inputValue, option: any) => {
                  return option.value.toUpperCase().indexOf(inputValue.toUpperCase()) !== -1
                }}
                allowClear
              />
            </Form.Item>
            <Form.Item
              label={t('llmProvider.providerForm.label.awsAccessKey')}
              required={!props.value?.awsAccessKeyConfigured}
              name={["rawConfigs", "awsAccessKey"]}
              rules={[
                {
                  required: !props.value?.awsAccessKeyConfigured,
                  message: t('llmProvider.providerForm.rules.awsAccessKeyRequired'),
                },
              ]}
            >
              <Input
                showCount
                allowClear
                maxLength={256}
                onChange={() => updateSecretClearRequest('awsAccessKey', false)}
              />
            </Form.Item>
            <Form.Item
              label={t('llmProvider.providerForm.label.awsSecretKey')}
              required={!props.value?.awsSecretKeyConfigured}
              name={["rawConfigs", "awsSecretKey"]}
              rules={[
                {
                  required: !props.value?.awsSecretKeyConfigured,
                  message: t('llmProvider.providerForm.rules.awsSecretKeyRequired'),
                },
              ]}
            >
              <Input
                showCount
                allowClear
                maxLength={256}
                onChange={() => updateSecretClearRequest('awsSecretKey', false)}
              />
            </Form.Item>
            {props.value && (
              <div style={{ marginBottom: '1rem' }}>
                <Text type="secondary">
                  {t('llmProvider.configuredCount', {
                    count: [props.value.awsAccessKeyConfigured, props.value.awsSecretKeyConfigured]
                      .filter(Boolean).length,
                  })}
                  {' '}
                  {t('llmProvider.providerForm.leaveBlankToKeep')}
                </Text>
                {(props.value.awsAccessKeyConfigured || props.value.awsSecretKeyConfigured) && (
                  <Link
                    style={{ marginLeft: '0.5rem' }}
                    onClick={() => {
                      const clearRequested = !(clearSecretRequests.awsAccessKey && clearSecretRequests.awsSecretKey);
                      updateSecretClearRequest('awsAccessKey', clearRequested);
                      updateSecretClearRequest('awsSecretKey', clearRequested);
                    }}
                  >
                    {t(clearSecretRequests.awsAccessKey && clearSecretRequests.awsSecretKey
                      ? 'llmProvider.providerForm.keepCredentials'
                      : 'llmProvider.providerForm.clearCredentials')}
                  </Link>
                )}
              </div>
            )}
          </>
        )
      }

      {
        providerType === 'vertex' && (
          <>
            <Form.Item
              label={t('llmProvider.providerForm.label.vertexRegion')}
              required
              name={["rawConfigs", "vertexRegion"]}
              rules={[
                {
                  required: true,
                  message: t('llmProvider.providerForm.rules.vertexRegionRequired'),
                },
              ]}
            >
              <AutoComplete
                options={providerConfig.availableRegions.map(r => ({ label: r, value: r }))}
                filterOption={(inputValue, option: any) => {
                  return option.value.toUpperCase().indexOf(inputValue.toUpperCase()) !== -1
                }}
                allowClear
                maxLength={64}
              />
            </Form.Item>
            <Form.Item
              label={t('llmProvider.providerForm.label.vertexProjectId')}
              required
              name={["rawConfigs", "vertexProjectId"]}
              rules={[
                {
                  required: true,
                  message: t('llmProvider.providerForm.rules.vertexProjectIdRequired'),
                },
              ]}
            >
              <Input
                showCount
                allowClear
                maxLength={256}
              />
            </Form.Item>
            <Form.Item
              label={t('llmProvider.providerForm.label.vertexAuthKey')}
              required={!props.value?.vertexAuthKeyConfigured}
            >
              <Form.Item
                name={["rawConfigs", "vertexAuthKey"]}
                noStyle
                rules={[
                  {
                    validator(rule, value) {
                      if (!value) {
                        if (props.value?.vertexAuthKeyConfigured || clearSecretRequests.vertexAuthKey) {
                          return Promise.resolve();
                        }
                        return Promise.reject(t('llmProvider.providerForm.rules.vertexAuthKeyRequired'));
                      }
                      try {
                        const authKeyObj = JSON.parse(value);
                        if (typeof authKeyObj !== 'object') {
                          return Promise.reject(t('llmProvider.providerForm.rules.vertexAuthKeyBadFormat'));
                        }
                        for (const key of ['client_email', 'private_key_id', 'private_key', 'token_uri']) {
                          if (!authKeyObj[key] || typeof authKeyObj[key] !== 'string' || !authKeyObj[key].trim()) {
                            return Promise.reject(t('llmProvider.providerForm.rules.vertexAuthKeyBadRequiredProperty', { key }));
                          }
                        }
                        return Promise.resolve();
                      } catch (e) {
                        return Promise.reject(t('llmProvider.providerForm.rules.vertexAuthKeyBadFormat'));
                      }
                    },
                  },
                ]}
              >
                <TextArea
                  rows={15}
                  onChange={() => updateSecretClearRequest('vertexAuthKey', false)}
                />
              </Form.Item>
              {props.value && (
                <div style={{ marginTop: '0.5rem' }}>
                  <Text type="secondary">
                    {t(props.value.vertexAuthKeyConfigured ? 'llmProvider.configured' : 'llmProvider.notConfigured')}
                    {' '}
                    {t('llmProvider.providerForm.leaveBlankToKeep')}
                  </Text>
                  {props.value.vertexAuthKeyConfigured && (
                    <Link
                      style={{ marginLeft: '0.5rem' }}
                      onClick={() => updateSecretClearRequest('vertexAuthKey', !clearSecretRequests.vertexAuthKey)}
                    >
                      {t(clearSecretRequests.vertexAuthKey
                        ? 'llmProvider.providerForm.keepCredentials'
                        : 'llmProvider.providerForm.clearCredentials')}
                    </Link>
                  )}
                </div>
              )}
              <div style={{ marginTop: '1rem' }}>
                <Link onClick={openSecretRefModal}>{t("llmProvider.providerForm.secretRefModal.entry")}</Link>
              </div>
            </Form.Item>
            <Form.Item
              label={t('llmProvider.providerForm.label.vertexTokenRefreshAhead')}
              tooltip={t('llmProvider.providerForm.tooltips.vertexTokenRefreshAheadTooltip')}
              name={["rawConfigs", "vertexTokenRefreshAhead"]}
            >
              <InputNumber
                min={1}
                max={1800}
                style={{ width: '100%' }}
              />
            </Form.Item>
            <Form.Item label={t('llmProvider.providerForm.label.geminiSafetySettings')}>
              <Form.List name={["rawConfigs", "parsed", "geminiSafetySettings"]} initialValue={[]}>
                {(fields, { add, remove }) => (
                  <>
                    <div className="ant-table ant-table-small">
                      <div className="ant-table-content">
                        <table style={{ tableLayout: "auto" }}>
                          <thead className="ant-table-thead">
                            <tr>
                              <th className="ant-table-cell">{t("llmProvider.providerForm.label.geminiSafetyCategory")}</th>
                              <th className="ant-table-cell">{t("llmProvider.providerForm.label.geminiSafetyThreshold")}</th>
                              <th className="ant-table-cell">{t("misc.action")}</th>
                            </tr>
                          </thead>
                          <tbody className="ant-table-tbody">
                            {
                              fields.length && fields.map(({ key, name, ...restField }, index) => (
                                <tr className="ant-table-row ant-table-row-level-0" key={index}>
                                  <td className="ant-table-cell">
                                    <Form.Item
                                      name={[name, 'category']}
                                      noStyle
                                      rules={[
                                        {
                                          validator(rule, value) {
                                            if (!value) {
                                              return Promise.reject(t("llmProvider.providerForm.rules.geminiSafetyCategoryRequired"));
                                            }
                                            for (let i = 0; i < index; ++i) {
                                              const prevValue = form.getFieldValue([
                                                'rawConfigs',
                                                'parsed',
                                                'geminiSafetySettings',
                                                i,
                                                'category',
                                              ]);
                                              if (prevValue === value) {
                                                return Promise.reject(t("llmProvider.providerForm.rules.geminiSafetyCategoryDuplicated"));
                                              }
                                            }
                                            return Promise.resolve();
                                          },
                                        },
                                      ]}
                                    >
                                      <AutoComplete
                                        options={providerConfig.safetySettings.categories.map(r => ({ label: r, value: r }))}
                                        filterOption={(inputValue, option: any) => {
                                          return option.value.toUpperCase().indexOf(inputValue.toUpperCase()) !== -1
                                        }}
                                        style={{ width: "250px" }}
                                        allowClear
                                      />
                                    </Form.Item>
                                  </td>
                                  <td className="ant-table-cell">
                                    <Form.Item
                                      name={[name, 'threshold']}
                                      noStyle
                                      rules={[{ required: true, message: t("llmProvider.providerForm.rules.geminiSafetyThresholdRequired") || '' }]}
                                    >
                                      <AutoComplete
                                        options={providerConfig.safetySettings.thresholds.map(r => ({ label: r, value: r }))}
                                        filterOption={(inputValue, option: any) => {
                                          return option.value.toUpperCase().indexOf(inputValue.toUpperCase()) !== -1
                                        }}
                                        style={{ width: "250px" }}
                                        allowClear
                                      />
                                    </Form.Item>
                                  </td>
                                  <td className="ant-table-cell">
                                    <MinusCircleOutlined onClick={() => remove(name)} />
                                  </td>
                                </tr>
                              )) || (
                                <tr className="ant-table-row ant-table-row-level-0">
                                  <td className="ant-table-cell" colSpan={4}>
                                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} style={{ margin: 0 }} />
                                  </td>
                                </tr>
                              )
                            }
                          </tbody>
                        </table>
                      </div>
                    </div>
                    <div>
                      <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add()}>
                        {t("llmProvider.providerForm.addGeminiSafetySetting")}
                      </Button>
                    </div>
                  </>)
                }
              </Form.List>
            </Form.Item>
          </>
        )
      }

      {
        providerType === 'vllm' && (
          <>
            <Form.List
              name={["rawConfigs", "vllmCustomUrls"]}
              initialValue={[null]}
              rules={[
                {
                  validator(rule, value) {
                    let protocol = '';
                    let contextPath = '';
                    for (const item of value) {
                      if (!item) {
                        continue;
                      }
                      let url;
                      try {
                        url = new URL(item);
                      } catch (e) {
                        return Promise.reject(t('llmProvider.providerForm.rules.invalidVllmCustomUrl') + item)
                      }
                      if (value.length > 1
                        && !/^(\b25[0-5]|\b2[0-4][0-9]|\b[01]?[0-9][0-9]?)(\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)){3}$/.test(url.hostname)) {
                        return Promise.reject(t('llmProvider.providerForm.rules.vllmCustomUrlMultipleValuesWithIpOnly'))
                      }
                      if (protocol && url.protocol !== protocol) {
                        return Promise.reject(t('llmProvider.providerForm.rules.vllmCustomUrlInconsistentProtocols'))
                      }
                      protocol = url.protocol;
                      if (contextPath && url.pathname !== contextPath) {
                        return Promise.reject(t('llmProvider.providerForm.rules.vllmCustomUrlInconsistentContextPaths'))
                      }
                      contextPath = url.pathname;
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            >
              {(fields, { add, remove }, { errors }) => (
                <>
                  {!fields.length ?
                    <div
                      style={{ marginBottom: '8px' }}
                    >
                      {t('llmProvider.providerForm.label.vllmCustomUrl')}
                    </div> : null
                  }

                  {fields.map((field, index) => (
                    <Form.Item
                      label={index === 0 ? t('llmProvider.providerForm.label.vllmCustomUrl') : ''}
                      required
                      key={index}
                      style={{ marginBottom: '0.5rem' }}
                    >
                      <Form.Item
                        {...field}
                        noStyle
                        rules={[
                          {
                            required: true,
                            pattern: /http(s)?:\/\/.+/,
                            message: t('llmProvider.providerForm.rules.vllmCustomUrlRequired') || '',
                          },
                        ]}
                      >
                        <Input
                          allowClear
                          type="url"
                          style={{ width: '94%' }}
                          placeholder={t('llmProvider.providerForm.placeholder.vllmCustomUrlPlaceholder') || ''}
                        />
                      </Form.Item>
                      <div style={{ display: "inline-block", width: '6%', textAlign: 'right' }}>
                        <Button
                          type="dashed"
                          disabled={!(fields.length > 1)}
                          onClick={() => remove(field.name)}
                          icon={<MinusCircleOutlined />}
                        />
                      </div>
                    </Form.Item>
                  ))}
                  <Form.Item>
                    <Button
                      type="dashed"
                      onClick={() => add()}
                      icon={<PlusOutlined />}
                    />
                    <Form.ErrorList errors={errors} />
                  </Form.Item>
                </>
              )}
            </Form.List>
          </>
        )
      }

      {/* 通用：流式首包超时（适用于所有供应商） */}
      <Form.Item
        label={t('llmProvider.providerForm.label.firstByteTimeout')}
        tooltip={t('llmProvider.providerForm.tooltips.firstByteTimeoutTooltip')}
        name={["rawConfigs", "firstByteTimeout"]}
      >
        <InputNumber
          min={0}
          style={{ width: '100%' }}
          placeholder={t('llmProvider.providerForm.placeholder.firstByteTimeoutPlaceholder') || ''}
        />
      </Form.Item>

      {/* 令牌降级 */}
      <Form.Item
        name="failoverEnabled"
        initialValue={false}
        label={t('llmProvider.providerForm.label.failoverEnabled')}
        valuePropName="checked"
        extra={t('llmProvider.providerForm.label.failoverEnabledExtra')}
      >
        <Switch onChange={e => setFailoverEnabled(e)} />
      </Form.Item>

      {
        failoverEnabled ?
          <>
            {/* 令牌不可用时需满足的最小连续请求失败次数 */}
            <Form.Item
              name="failureThreshold"
              label={t('llmProvider.providerForm.label.failureThreshold')}
              rules={[
                { required: true, message: t("llmProvider.providerForm.rules.failureThresholdRequired") },
              ]}
              initialValue={1}
            >
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>

            {/* 令牌可用时需满足的最小连续健康检测成功次数 */}
            <Form.Item
              name="successThreshold"
              label={t('llmProvider.providerForm.label.successThreshold')}
              rules={[
                { required: true, message: t("llmProvider.providerForm.rules.successThresholdRequired") },
              ]}
              initialValue={1}
            >
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>

            {/* 健康检测请求发起间隔 */}
            <Form.Item
              name="healthCheckInterval"
              label={t('llmProvider.providerForm.label.healthCheckInterval')}
              rules={[
                { required: true, message: t("llmProvider.providerForm.rules.healthCheckIntervalRequired") },
              ]}
              initialValue={5000}
            >
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>

            {/* 健康检测请求超时时间 */}
            <Form.Item
              name="healthCheckTimeout"
              label={t('llmProvider.providerForm.label.healthCheckTimeout')}
              rules={[
                { required: true, message: t("llmProvider.providerForm.rules.healthCheckTimeoutRequired") },
              ]}
              initialValue={10000}
            >
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>

            {/* 健康检测请求使用的模型名称 */}
            <Form.Item
              name="healthCheckModel"
              label={t('llmProvider.providerForm.label.healthCheckModel')}
              rules={[
                { required: true, message: t("llmProvider.providerForm.rules.healthCheckModelRequired") },
              ]}
            >
              <Input />
            </Form.Item>
          </>
          : null
      }

      <Form.Item
        label={t('serviceSource.serviceSourceForm.proxyName')}
        initialValue={''}
        style={{ flex: 1, marginRight: '8px' }}
      >
        <Form.Item name="proxyName" noStyle>
          <Select
            options={proxyServerOptions || []}
          />
        </Form.Item>
        <div>{t('serviceSource.serviceSourceForm.proxyServerLimitations')}</div>
      </Form.Item>

      <Modal
        title={t("llmProvider.providerForm.secretRefModal.title")}
        open={secretRefModalVisible}
        onOk={closeSecretRefModal}
        onCancel={closeSecretRefModal}
        footer={[
          <Button key="submit" type="primary" onClick={closeSecretRefModal}>
            OK
          </Button>,
        ]}
      >
        {t("llmProvider.providerForm.secretRefModal.content_brief")}
        <ul style={{ margin: '1rem 0' }}>
          <li>
            {t("llmProvider.providerForm.secretRefModal.content_sameNs")}
            <br />
            <Text code>{'${secret.secret-name.field-name}'}</Text>
            <br />
            {t("llmProvider.providerForm.secretRefModal.example")}
            <Text code>{'${secret.my-token-secret.openai-token}'}</Text>
          </li>
          <li>
            {t("llmProvider.providerForm.secretRefModal.content_diffNs")}
            <br />
            <Text code>{'${secret.ns-name/secret-name.field-name}'}</Text>
            <br />
            {t("llmProvider.providerForm.secretRefModal.example")}
            <Text code>{'${secret.ai-ns/my-token-secret.openai-token}'}</Text>
          </li>
        </ul>
        {t("llmProvider.providerForm.secretRefModal.roleConfig")}
      </Modal>
    </Form>
  );
});

export default ProviderForm;
