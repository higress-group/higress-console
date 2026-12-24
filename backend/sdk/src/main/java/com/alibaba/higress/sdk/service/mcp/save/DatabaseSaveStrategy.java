/*
 * Copyright (c) 2022-2024 Alibaba Group Holding Ltd.
 *
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with
 * the License. You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on
 * an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the
 * specific language governing permissions and limitations under the License.
 */
package com.alibaba.higress.sdk.service.mcp.save;

import java.util.Collections;
import java.util.List;

import org.apache.commons.collections4.CollectionUtils;
import org.apache.commons.lang3.StringUtils;

import com.alibaba.higress.sdk.exception.BusinessException;
import com.alibaba.higress.sdk.exception.ValidationException;
import com.alibaba.higress.sdk.model.Route;
import com.alibaba.higress.sdk.model.mcp.McpServer;
import com.alibaba.higress.sdk.model.mcp.McpServerConfigMap;
import com.alibaba.higress.sdk.model.mcp.McpServerTypeEnum;
import com.alibaba.higress.sdk.service.RouteService;
import com.alibaba.higress.sdk.service.consumer.ConsumerService;
import com.alibaba.higress.sdk.service.kubernetes.KubernetesClientService;
import com.alibaba.higress.sdk.service.kubernetes.KubernetesModelConverter;
import com.alibaba.higress.sdk.service.mcp.McpServerConfigMapHelper;
import com.alibaba.higress.sdk.service.mcp.McpServerDBConfigDsnConverter;
import com.alibaba.higress.sdk.service.mcp.McpServerDBConfigValidator;

import lombok.extern.slf4j.Slf4j;

/**
 * @author lvshui
 */
@Slf4j
public class DatabaseSaveStrategy extends AbstractMcpServerSaveStrategy {

    public DatabaseSaveStrategy(KubernetesClientService kubernetesClientService,
        KubernetesModelConverter kubernetesModelConverter, ConsumerService consumerService, RouteService routeService) {
        super(kubernetesClientService, kubernetesModelConverter, consumerService, routeService);
    }

    @Override
    public boolean support(McpServer mcpServer) {
        return McpServerTypeEnum.DATABASE.equals(mcpServer.getType());
    }

    @Override
    protected void doSaveMcpServerConfig(McpServer mcpInstance) {
        doSaveMcpServerConfig(mcpInstance, null);
    }

    @Override
    protected Route buildRouteRequest(McpServer instance) {
        // Both SDK save paths persist the Ingress first. Reject incomplete
        // credentials before making any changes to that route.
        McpServerDBConfigValidator.validate(instance.getDbConfig(), instance.getDbType());
        String username = instance.getMcpUsername();
        if (StringUtils.isBlank(username) || username.contains(":")) {
            throw new ValidationException("A database MCP username without ':' is required.");
        }
        if (StringUtils.isEmpty(instance.getMcpPassword())) {
            retainedPassword(instance, mcpServerConfigMapHelper.getMcpConfig().getServers());
        } else if (StringUtils.isBlank(instance.getMcpPassword())) {
            throw new ValidationException("The MCP password cannot be blank.");
        }
        return super.buildRouteRequest(instance);
    }

    private String retainedPassword(McpServer instance, List<McpServerConfigMap.Server> servers) {
        return servers.stream()
            .filter(server -> instance.getName().equals(server.getName())
                && McpServerTypeEnum.DATABASE.getValue().equals(server.getType()))
            .map(McpServerConfigMap.Server::getConfig)
            .filter(config -> config != null && instance.getMcpUsername().equals(config.getUsername()))
            .map(McpServerConfigMap.DBServerConfig::getPassword).filter(StringUtils::isNotBlank).findFirst()
            .orElseThrow(() -> new ValidationException("A password is required for this database MCP username."));
    }

    @Override
    protected void doSaveMcpServerConfig(McpServer mcpInstance, Route previousRoute) {
        String dsn = McpServerDBConfigDsnConverter.toDsn(mcpInstance.getDbConfig(), mcpInstance.getDbType());
        try {
            McpServerConfigMap.DBServerConfig dbConfig = new McpServerConfigMap.DBServerConfig();
            dbConfig.setDsn(dsn);
            dbConfig.setDbType(mcpInstance.getDbType().getValue());

            dbConfig.setUsername(mcpInstance.getMcpUsername());
            mcpServerConfigMapHelper.updateServerConfig(servers -> {
                // Read the password from the same resource version that we replace.
                dbConfig.setPassword(StringUtils.isEmpty(mcpInstance.getMcpPassword())
                    ? retainedPassword(mcpInstance, servers) : mcpInstance.getMcpPassword());
                // A manually scoped server can be narrower than its Ingress. Only an
                // explicit domain change should replace that scope, including a clear.
                boolean domainsChanged = previousRoute != null && !CollectionUtils.isEqualCollection(
                    CollectionUtils.emptyIfNull(previousRoute.getDomains()), CollectionUtils.emptyIfNull(mcpInstance.getDomains()));
                boolean hasScope = servers.stream().anyMatch(server -> mcpInstance.getName().equals(server.getName())
                    && CollectionUtils.isNotEmpty(server.getDomainList()));
                servers.removeIf(server -> server.getName().equals(mcpInstance.getName()));

                McpServerConfigMap.Server server = new McpServerConfigMap.Server();
                server.setName(mcpInstance.getName());
                server.setPath(McpServerConfigMapHelper.generateMcpServerPath(mcpInstance.getName()));
                server.setType(McpServerTypeEnum.DATABASE.getValue());
                server.setConfig(dbConfig);
                if (!hasScope || domainsChanged) {
                    server.setDomainList(mcpInstance.getDomains() == null ? Collections.emptyList() : mcpInstance.getDomains());
                }
                servers.add(server);
            });
            mcpInstance.setMcpPasswordConfigured(true);
        } catch (Exception e) {
            throw new BusinessException("Error occurs when add or update mcp servers config: ", e);
        }
    }

}
