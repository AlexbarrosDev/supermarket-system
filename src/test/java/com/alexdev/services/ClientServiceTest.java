package com.alexdev.services;

import com.alexdev.domain.address.Address;
import com.alexdev.domain.client.Client;
import com.alexdev.domain.client.ClientStatus;
import com.alexdev.dtos.request.address.AddressCreateDTO;
import com.alexdev.dtos.request.address.AddressUpdateDTO;
import com.alexdev.dtos.request.client.ClientCreateDTO;
import com.alexdev.dtos.request.client.ClientStatusUpdateDTO;
import com.alexdev.dtos.request.client.ClientUpdateDTO;
import com.alexdev.dtos.response.address.AddressDetailsDTO;
import com.alexdev.dtos.response.client.ClientDetailsDTO;
import com.alexdev.dtos.response.client.ClientSummaryDTO;
import com.alexdev.exceptions.BusinessException;
import com.alexdev.exceptions.ResourceNotFoundException;
import com.alexdev.mappers.AddressMapper;
import com.alexdev.mappers.ClientMapper;
import com.alexdev.repositories.ClientRepository;
import com.alexdev.repositories.SaleRepository;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class ClientServiceTest {

    @Mock
    private ClientRepository clientRepository;

    @Mock
    private SaleRepository saleRepository;

    @Mock
    private ClientMapper clientMapper;

    @Mock
    private AddressMapper addressMapper;

    @InjectMocks
    private ClientService clientService;

    @Nested
    class FindAllClients {

        @Test
        void shouldFindAllClients() {

            // Arrange
            Client client = createClient();
            List<Client> clients = List.of(client);

            ClientSummaryDTO clientSummaryDTO = createClientSummaryDTO(client);
            List<ClientSummaryDTO> clientSummaryDTOs = List.of(clientSummaryDTO);

            when(clientRepository.findAll()).thenReturn(clients);
            when(clientMapper.clientEntityListToClientSummaryDTOList(clients))
                    .thenReturn(clientSummaryDTOs);

            // Act
            List<ClientSummaryDTO> result = clientService.findAllClients();

            // Assert
            assertEquals(1L, result.getFirst().id());
            assertEquals("Client", result.getFirst().name());
            assertEquals(clientSummaryDTO, result.getFirst());

            verify(clientRepository, times(1)).findAll();
            verify(clientMapper, times(1))
                    .clientEntityListToClientSummaryDTOList(clients);
        }

        @Test
        void shouldThrowResourceNotFoundExceptionWhenClientListIsEmpty() {

            when(clientRepository.findAll()).thenReturn(List.of());

            assertThrows(ResourceNotFoundException.class,
                    () ->  clientService.findAllClients());

            verify(clientRepository, times(1)).findAll();
            verify(clientMapper, never()).clientEntityListToClientSummaryDTOList(any());
        }
    }

    @Nested
    class FindClientById {

        @Test
        void shouldFindClientById() {

            // Arrange
            Client client = createClient();

            ClientDetailsDTO clientDetailsDTO = createClientDetailsDTO(client);

            when(clientRepository.findById(1L)).thenReturn(Optional.of(client));
            when(clientMapper.clientEntityToClientDetailsDTO(client))
                    .thenReturn(clientDetailsDTO);

            // Act
            ClientDetailsDTO result = clientService.findClientById(1L);

            // Assert
            assertNotNull(result);
            assertEquals(1L, result.id());
            assertEquals("Client", result.name());

            verify(clientRepository, times(1)).findById(1L);
            verify(clientMapper, times(1)).clientEntityToClientDetailsDTO(client);
        }

        @Test
        void shouldThrowResourceNotFoundExceptionWhenClientIsNotFound() {

            when(clientRepository.findById(1L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class,
                    () ->  clientService.findClientById(1L));

            verify(clientRepository, times(1)).findById(1L);
            verify(clientMapper, never()).clientEntityToClientDetailsDTO(any());
        }
    }

    @Nested
    class CreateClient {

        @Test
        void shouldCreateClient() {

            // Arrange
            ClientCreateDTO clientCreateDTO = createClientCreateDTO();
            Client client = createClient();
            ClientDetailsDTO clientDetailsDTO = createClientDetailsDTO(client);

            when(clientRepository.existsByCpf(clientCreateDTO.cpf())).thenReturn(false);
            when(clientMapper.clientCreateDTOToClientEntity(clientCreateDTO))
                    .thenReturn(client);
            when(clientMapper.clientEntityToClientDetailsDTO(client))
                    .thenReturn(clientDetailsDTO);
            when(clientRepository.save(client)).thenReturn(client);

            // Act
            ClientDetailsDTO result = clientService.createClient(clientCreateDTO);

            // Assert
            assertNotNull(result);
            assertEquals(1L, result.id());
            assertEquals("Client", result.name());
            assertEquals(1L, result.address().id());
            assertEquals("Oswaldo Cruz", client.getAddress().getStreet());

            verify(clientRepository, times(1))
                    .existsByCpf(clientCreateDTO.cpf());
            verify(clientMapper, times(1))
                    .clientCreateDTOToClientEntity(clientCreateDTO);
            verify(clientMapper, times(1))
                    .clientEntityToClientDetailsDTO(client);
            verify(clientRepository, times(1)).save(client);
        }

        @Test
        void shouldThrowBusinessExceptionWhenClientExistsByCpf() {

            ClientCreateDTO dto = createClientCreateDTO();

            when(clientRepository.existsByCpf(dto.cpf())).thenReturn(true);

            assertThrows(BusinessException.class,
                    () ->  clientService.createClient(createClientCreateDTO()));

            verify(clientRepository, times(1))
                    .existsByCpf(dto.cpf());
            verify(clientMapper, never()).clientCreateDTOToClientEntity(any());
            verify(addressMapper, never()).addressCreateDTOToAddressEntity(any());
            verify(clientMapper, never()).clientEntityToClientDetailsDTO(any());
            verify(clientRepository, never()).save(any());
        }
    }

    @Nested
    class UpdateClient {

        @Test
        void shouldUpdateClient() {

            Client client = createClient();
            ClientUpdateDTO clientUpdateDTO = createClientUpdateDTO();
            ClientDetailsDTO clientDetailsDTO = createClientDetailsDTO(client);

            when(clientRepository.findById(1L)).thenReturn(Optional.of(client));

            when(clientMapper.clientEntityToClientDetailsDTO(client))
                    .thenReturn(clientDetailsDTO);

            ClientDetailsDTO result = clientService.updateClient(1L, clientUpdateDTO);

            assertNotNull(result);
            assertEquals(1L, result.id());
            assertEquals("Client", result.name());
            assertEquals(1L, result.address().id());

            verify(clientRepository, times(1)).findById(1L);

            verify(clientMapper, times(1))
                    .updateClientFromDTO(clientUpdateDTO, client);

            verify(clientMapper, times(1))
                    .clientEntityToClientDetailsDTO(client);
        }

        @Test
        void shouldThrowResourceNotFoundExceptionWhenClientIsNotFound() {

            ClientUpdateDTO dto = createClientUpdateDTO();

            when(clientRepository.findById(1L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class,
                    () -> clientService.updateClient(1L, dto));

            verify(clientRepository, times(1)).findById(1L);
            verify(clientMapper, never()).clientUpdateDTOToClientEntity(any());
            verify(clientMapper, never()).clientEntityToClientDetailsDTO(any());

        }
    }

    @Nested
    class UpdateClientStatus {

        @Test
        void shouldUpdateClientStatus() {

            // Arrange
            Client client = createClient();
            ClientDetailsDTO clientDetailsDTO = createClientDetailsDTO(client);
            ClientStatusUpdateDTO clientStatusUpdateDTO = new ClientStatusUpdateDTO(ClientStatus.INACTIVE);

            when(clientRepository.findById(1L)).thenReturn(Optional.of(client));
            when(clientMapper.clientEntityToClientDetailsDTO(client)).thenReturn(clientDetailsDTO);

            // Act
            ClientDetailsDTO result = clientService.updateClientStatus(1L, clientStatusUpdateDTO);

            // Assert
            assertEquals(ClientStatus.INACTIVE, client.getStatus());
            assertEquals(1L, result.id());
            assertEquals("Client",  result.name());

            verify(clientRepository, times(1)).findById(1L);
            verify(clientMapper, times(1)).clientEntityToClientDetailsDTO(client);
        }

        @Test
        void shouldThrowResourceNotFoundExceptionWhenClientIsNotFound() {

            ClientStatusUpdateDTO clientStatusUpdateDTO = new ClientStatusUpdateDTO(ClientStatus.INACTIVE);

            when(clientRepository.findById(1L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class,
                    () -> clientService.updateClientStatus(1L, clientStatusUpdateDTO));

            verify(clientRepository, times(1)).findById(1L);
            verify(clientMapper, never()).clientEntityToClientDetailsDTO(any());
        }

        @Test
        void shouldTrowBusinessExceptionWhenStatusIsAlreadyActive() {

            Client client = createClient();
            ClientStatusUpdateDTO clientStatusUpdateDTO = new ClientStatusUpdateDTO(ClientStatus.ACTIVE);

            when(clientRepository.findById(1L)).thenReturn(Optional.of(client));

            assertThrows(BusinessException.class,
                    () ->  clientService.updateClientStatus(1L, clientStatusUpdateDTO));

            verify(clientRepository, times(1)).findById(1L);
            verify(clientMapper, never()).clientEntityToClientDetailsDTO(any());
        }
    }

    @Nested
    class deleteClientById {

        @Test
        void shouldDeleteClientById() {

            // Arrange
            Client client = createClient();

            when(clientRepository.findById(1L)).thenReturn(Optional.of(client));
            when(saleRepository.existsByClientId(1L)).thenReturn(false);

            // Act
            clientService.deleteClientById(1L);

            verify(clientRepository, times(1)).findById(1L);
            verify(saleRepository, times(1)).existsByClientId(1L);
            verify(clientRepository, times(1)).delete(client);
        }

        @Test
        void shouldThrowResourceNotFoundExceptionWhenClientIsNotFound() {

            when(clientRepository.findById(1L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class,
                    () ->  clientService.deleteClientById(1L));

            verify(clientRepository, times(1)).findById(1L);
            verify(saleRepository, never()).existsByClientId(anyLong());
            verify(clientRepository, never()).delete(any());
        }

        @Test
        void shouldTrowBusinessExceptionWhenExistsByClientId() {

            Client client = createClient();

            when(clientRepository.findById(1L)).thenReturn(Optional.of(client));
            when(saleRepository.existsByClientId(1L)).thenReturn(true);

            assertThrows(BusinessException.class,
                    () ->  clientService.deleteClientById(1L));

            verify(clientRepository, times(1)).findById(1L);
            verify(saleRepository, times(1)).existsByClientId(1L);
            verify(clientRepository, never()).delete(any());
        }
    }

    private ClientCreateDTO createClientCreateDTO() {

        AddressCreateDTO addressCreateDTO = new AddressCreateDTO(
                "Oswaldo Cruz",
                "23",
                "Rio de Janeiro",
                "RJ",
                "00000000"
        );

        return new ClientCreateDTO(
                "Client",
                "54195090830",
                ClientStatus.ACTIVE,
                "15999999999",
                addressCreateDTO
        );
    }

    private Client createClient() {

        Address address = new Address(
                "Oswaldo Cruz",
                "23",
                "Rio de Janeiro",
                "RJ",
                "00000000"
        );
        address.setId(1L);

        Client client = new Client();
        client.setId(1L);
        client.setName("Client");
        client.setCpf("77853944829");
        client.setStatus(ClientStatus.ACTIVE);
        client.setPhone("15999999999");
        client.setAddress(address);
        client.setRegistrationDate(Instant.now());

        return client;
    }

    private ClientDetailsDTO createClientDetailsDTO(Client client) {
        AddressDetailsDTO addressDetailsDTO = new AddressDetailsDTO(
                client.getAddress().getId(),
                client.getAddress().getStreet(),
                client.getAddress().getNumber(),
                client.getAddress().getCity(),
                client.getAddress().getState(),
                client.getAddress().getZip()
        );

        return new ClientDetailsDTO(
                client.getId(),
                client.getName(),
                client.getCpf(),
                client.getStatus(),
                client.getPhone(),
                client.getRegistrationDate(),
                addressDetailsDTO);
    }

    private ClientSummaryDTO createClientSummaryDTO(Client client) {

        return new ClientSummaryDTO(
                client.getId(),
                client.getName()
        );
    }

    private ClientUpdateDTO createClientUpdateDTO() {

        AddressUpdateDTO addressDTO = new AddressUpdateDTO(
                "Oswaldo Cruz",
                "23",
                "Rio de Janeiro",
                "RJ",
                "00000000"
        );

        return new ClientUpdateDTO(
                "Client",
                "15999999998",
                addressDTO
        );
    }
}