import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Form, Input, Modal, Typography } from 'antd';
import type { Rule } from 'antd/es/form';
import React from 'react';
import { useTranslation } from 'react-i18next';

const { Text, Link } = Typography;

interface WriteOnlySecretListProps {
  name: string | Array<string | number>;
  editing: boolean;
  configuredCount: number;
  clearRequested: boolean;
  keepText: string;
  clearText: string;
  appendText: string;
  rules: Rule[];
  onClear: () => void;
  onChange?: () => void;
  label?: React.ReactNode;
  footer?: React.ReactNode;
  renderActions?: (index: number) => React.ReactNode;
}

const WriteOnlySecretList: React.FC<WriteOnlySecretListProps> = (props) => {
  const { t } = useTranslation();
  const {
    name,
    editing,
    configuredCount,
    clearRequested,
    keepText,
    clearText,
    appendText,
    rules,
    onClear,
    onChange,
    label,
    footer,
    renderActions,
  } = props;

  const toggleClear = () => {
    if (clearRequested) {
      onClear();
      return;
    }
    Modal.confirm({
      title: t('common.writeOnlySecret.clearConfirmTitle'),
      content: t('common.writeOnlySecret.clearConfirmContent'),
      okText: t('misc.confirm'),
      cancelText: t('misc.cancel'),
      onOk: onClear,
    });
  };

  return (
    <Form.List name={name} initialValue={[null]}>
      {(fields, { add, remove }, { errors }) => (
        <>
          {editing && (
            <div style={{ marginBottom: '0.5rem' }}>
              <Text type="secondary">
                {t('common.writeOnlySecret.configuredCount', { count: configuredCount })}
                {' '}
                {t('common.writeOnlySecret.leaveBlankToKeep')}
                {' '}
                {appendText}
              </Text>
              {!!configuredCount && (
                <Link
                  style={{ marginLeft: '0.5rem' }}
                  onClick={toggleClear}
                >
                  {clearRequested ? keepText : clearText}
                </Link>
              )}
            </div>
          )}
          {!fields.length && label ? (
            <div style={{ marginBottom: '8px' }}>
              {label}
            </div>
          ) : null}

          {fields.map((field, index) => (
            <Form.Item
              label={index === 0 ? label : ''}
              required={false}
              key={field.key}
              style={{ marginBottom: '0.5rem' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Form.Item
                  {...field}
                  validateTrigger={['onChange', 'onBlur']}
                  rules={rules}
                  noStyle
                >
                  <Input
                    style={{ flex: 1, minWidth: 0 }}
                    onChange={onChange}
                  />
                </Form.Item>
                {renderActions?.(index)}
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
          {footer ? (
            <div style={{ marginTop: '1rem' }}>
              {footer}
            </div>
          ) : null}
        </>
      )}
    </Form.List>
  );
};

export default WriteOnlySecretList;
